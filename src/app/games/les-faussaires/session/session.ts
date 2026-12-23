import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { formatDe, type Format } from '../domaine/format';
import { nuitSuivante, premiereNuit, tirerFaussaires, victimeDe } from '../domaine/nuit';
import type { Alea, Camp, Configuration } from '../domaine/types';
import { exAequo, vainqueur } from '../domaine/vote';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionFaussaires, type SuiteDuDebat } from './types';

export type Horloge = () => number;

const MILLISECONDES_PAR_MINUTE = 60_000;

export function demarrerSession(configuration: Configuration, alea: Alea): SessionFaussaires {
  validerConfiguration(configuration);
  const nombre = configuration.prenoms.length;
  const faussaires = tirerFaussaires(nombre, alea);
  return {
    version: VERSION_SESSION,
    configuration: { ...configuration, prenoms: [...configuration.prenoms] },
    faussaires,
    premierAParler: Math.floor(alea() * nombre),
    nuits: [premiereNuit(nombre, faussaires, alea)],
    votes: configuration.prenoms.map(() => null),
    jours: [],
    etape: { phase: 'nuit', joueur: 0, temps: 'lecture', vu: false },
  };
}

export function formatDeLaPartie(session: SessionFaussaires): Format {
  return formatDe(session.configuration.prenoms.length);
}

/** Le camp qui a gagné, `null` tant que la partie continue. */
export function campVainqueur(session: SessionFaussaires): Camp | null {
  return vainqueur(
    session.faussaires,
    joueursReveles(session),
    formatDeLaPartie(session).erreursPourPerdre,
  );
}

/** Les joueurs déjà désignés par la table : leur camp est connu de tous. */
export function joueursReveles(session: SessionFaussaires): number[] {
  return session.jours.map((jour) => jour.designe);
}

/** Les faussaires démasqués : ils parlent encore, mais ne touchent plus le téléphone. */
export function faussairesDemasques(session: SessionFaussaires): number[] {
  return joueursReveles(session).filter((id) => session.faussaires.includes(id));
}

export function estDerniereNuit(session: SessionFaussaires): boolean {
  return session.nuits.length >= formatDeLaPartie(session).nuits;
}

/** Le joueur en cours a affiché son télégramme, ou la confirmation de son choix. */
export function voirTelegramme(session: SessionFaussaires): SessionFaussaires {
  const etape = exigerPhase(session, 'nuit');
  return etape.vu ? session : { ...session, etape: { ...etape, vu: true } };
}

/**
 * Télégramme lu : reste à dire à qui l'on se fie. La dernière nuit, il n'y a plus rien à truquer :
 * le téléphone passe directement au suivant. Il passe aussi au suivant une fois la confirmation lue.
 */
export function poserLaCarte(session: SessionFaussaires, horloge: Horloge): SessionFaussaires {
  const etape = exigerPhase(session, 'nuit');
  if (etape.temps === 'confiance') {
    throw new ErreurSession('ETAPE_INCORRECTE', 'télégramme déjà posé');
  }
  if (!etape.vu) {
    throw new ErreurSession('TELEGRAMME_PAS_VU');
  }
  return etape.temps === 'confirmation' || estDerniereNuit(session)
    ? passerAuSuivant(session, etape.joueur, horloge)
    : { ...session, etape: { ...etape, temps: 'confiance' } };
}

/**
 * Tout le monde fait le même geste. Celui d'un honnête ne change rien au jeu ; celui d'un faussaire
 * choisit de qui le prochain télégramme sera truqué. Chacun lit ensuite une confirmation.
 */
export function faireConfiance(
  session: SessionFaussaires,
  choix: number,
  alea: Alea,
): SessionFaussaires {
  const etape = exigerPhase(session, 'nuit');
  if (etape.temps !== 'confiance') {
    throw new ErreurSession('ETAPE_INCORRECTE', 'télégramme pas encore posé');
  }
  if (!joueursDeConfiance(session, etape.joueur).includes(choix)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  const { faussaires, configuration, nuits } = session;
  const complice = faussaires.includes(etape.joueur) && faussaires.includes(choix);
  const retenu = complice
    ? victimeDe(choix, faussaires, configuration.prenoms.length, alea)
    : choix;
  const nuit = nuits[nuits.length - 1];
  return {
    ...session,
    nuits: [
      ...nuits.slice(0, -1),
      { ...nuit, confiances: avecLeChoix(nuit.confiances, etape.joueur, retenu) },
    ],
    etape: {
      phase: 'nuit',
      joueur: etape.joueur,
      temps: 'confirmation',
      vu: false,
      ...(complice ? { complice: choix } : {}),
    },
  };
}

/** Tous les autres, sauf un faussaire démasqué : il ne lit plus de télégramme. */
export function joueursDeConfiance(session: SessionFaussaires, joueur: number): number[] {
  return joueursAuTelephone(session).filter((id) => id !== joueur);
}

/** Tous ceux dont le camp n'est pas encore connu. */
export function joueursAAccuser(session: SessionFaussaires): number[] {
  const reveles = joueursReveles(session);
  return tousLesJoueurs(session).filter((id) => !reveles.includes(id));
}

/** Les mêmes, sauf celui qui vote. */
export function suspectsDe(session: SessionFaussaires, votant: number): number[] {
  return joueursAAccuser(session).filter((id) => id !== votant);
}

/** Ce qui suit le débat en cours : une accusation, ou une autre nuit si l'on n'accuse qu'à la fin. */
export function suiteDuDebat(session: SessionFaussaires): SuiteDuDebat {
  return formatDeLaPartie(session).accusation === 'chaque-jour' || estDerniereNuit(session)
    ? 'vote'
    : 'nuit';
}

/** Le débat est clos sans accusation : le téléphone refait le tour. */
export function passerALaNuit(session: SessionFaussaires, alea: Alea): SessionFaussaires {
  exigerPhase(session, 'debat');
  if (suiteDuDebat(session) !== 'nuit') {
    throw new ErreurSession('ETAPE_INCORRECTE', 'le débat mène à une accusation');
  }
  return nouvelleNuit(session, alea);
}

/** Le débat est clos : la table montre du doigt, ou le vote commence par le premier de la tablée. */
export function passerAuVote(session: SessionFaussaires): SessionFaussaires {
  exigerPhase(session, 'debat');
  if (suiteDuDebat(session) !== 'vote') {
    throw new ErreurSession('ETAPE_INCORRECTE', 'pas encore d’accusation');
  }
  return {
    ...session,
    etape:
      formatDeLaPartie(session).vote === 'doigt'
        ? { phase: 'designation' }
        : { phase: 'vote', joueur: joueursAuTelephone(session)[0] },
  };
}

/** La table a touché le joueur le plus montré du doigt : son camp est révélé. */
export function accuser(session: SessionFaussaires, choix: number): SessionFaussaires {
  exigerPhase(session, 'designation');
  if (!joueursAAccuser(session).includes(choix)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  return designer(session, choix);
}

/** Après le dernier vote, le décompte des voix, ou l'égalité que la table départage. */
export function voter(session: SessionFaussaires, suspect: number): SessionFaussaires {
  const { joueur } = exigerPhase(session, 'vote');
  if (!suspectsDe(session, joueur).includes(suspect)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  const apresLeVote = { ...session, votes: avecLeChoix(session.votes, joueur, suspect) };
  const suivant = joueurSuivant(session, joueur);
  if (suivant !== undefined) {
    return { ...apresLeVote, etape: { phase: 'vote', joueur: suivant } };
  }
  const enTete = exAequo(apresLeVote.votes);
  return enTete.length > 1
    ? { ...apresLeVote, etape: { phase: 'egalite', exAequo: enTete } }
    : { ...apresLeVote, etape: { phase: 'depouillement', designe: enTete[0] } };
}

/** Toute la table regarde : le camp du joueur désigné est révélé. */
export function reveler(session: SessionFaussaires): SessionFaussaires {
  return designer(session, exigerPhase(session, 'depouillement').designe);
}

/** La table a départagé les ex æquo à main levée : le camp de celui-là est révélé. */
export function departager(session: SessionFaussaires, choix: number): SessionFaussaires {
  const etape = exigerPhase(session, 'egalite');
  if (!etape.exAequo.includes(choix)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  return designer(session, choix);
}

/** Après la révélation : l'écran de fin si un camp a gagné, sinon une nouvelle nuit. */
export function suite(session: SessionFaussaires, alea: Alea): SessionFaussaires {
  exigerPhase(session, 'revelation');
  return campVainqueur(session) === null
    ? nouvelleNuit(session, alea)
    : { ...session, etape: { phase: 'fin' } };
}

function nouvelleNuit(session: SessionFaussaires, alea: Alea): SessionFaussaires {
  const nuit = nuitSuivante(
    session.configuration.prenoms.length,
    session.faussaires,
    joueursReveles(session),
    session.nuits,
    alea,
  );
  return {
    ...session,
    nuits: [...session.nuits, nuit],
    votes: session.votes.map(() => null),
    etape: {
      phase: 'nuit',
      joueur: joueursAuTelephone(session)[0],
      temps: 'lecture',
      vu: false,
    },
  };
}

export function rejouer(session: SessionFaussaires, alea: Alea): SessionFaussaires {
  exigerPhase(session, 'fin');
  return demarrerSession(session.configuration, alea);
}

function avecLeChoix(
  choix: readonly (number | null)[],
  joueur: number,
  sien: number,
): (number | null)[] {
  return choix.map((celui, id) => (id === joueur ? sien : celui));
}

function designer(session: SessionFaussaires, designe: number): SessionFaussaires {
  return {
    ...session,
    jours: [...session.jours, { votes: session.votes, designe }],
    etape: { phase: 'revelation' },
  };
}

function passerAuSuivant(
  session: SessionFaussaires,
  joueur: number,
  horloge: Horloge,
): SessionFaussaires {
  const suivant = joueurSuivant(session, joueur);
  return {
    ...session,
    etape:
      suivant === undefined
        ? {
            phase: 'debat',
            fin: horloge() + session.configuration.discussion * MILLISECONDES_PAR_MINUTE,
          }
        : { phase: 'nuit', joueur: suivant, temps: 'lecture', vu: false },
  };
}

function tousLesJoueurs(session: SessionFaussaires): number[] {
  return session.configuration.prenoms.map((_, id) => id);
}

/** Ceux entre qui le téléphone passe, dans l'ordre de la tablée. */
export function joueursAuTelephone(session: SessionFaussaires): number[] {
  const demasques = faussairesDemasques(session);
  return tousLesJoueurs(session).filter((id) => !demasques.includes(id));
}

function joueurSuivant(session: SessionFaussaires, joueur: number): number | undefined {
  return joueursAuTelephone(session).find((id) => id > joueur);
}
