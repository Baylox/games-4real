import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { nuitSuivante, premiereNuit, tirerFaussaires } from '../domaine/nuit';
import type { Alea, Configuration } from '../domaine/types';
import { exAequo, NUITS_AU_PLUS, vainqueur } from '../domaine/vote';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionFaussaires } from './types';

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

/** Les joueurs déjà désignés par la table : leur camp est connu de tous. */
export function joueursReveles(session: SessionFaussaires): number[] {
  return session.jours.map((jour) => jour.designe);
}

/** Les faussaires démasqués : ils parlent encore, mais ne touchent plus le téléphone. */
export function faussairesDemasques(session: SessionFaussaires): number[] {
  return joueursReveles(session).filter((id) => session.faussaires.includes(id));
}

export function estDerniereNuit(session: SessionFaussaires): boolean {
  return session.nuits.length >= NUITS_AU_PLUS;
}

/** Le joueur en cours a affiché son télégramme. */
export function voirTelegramme(session: SessionFaussaires): SessionFaussaires {
  const etape = exigerPhase(session, 'nuit');
  return etape.vu ? session : { ...session, etape: { ...etape, vu: true } };
}

/**
 * Télégramme lu : reste à dire à qui l'on se fie. La dernière nuit, il n'y a plus rien à truquer :
 * le téléphone passe directement au suivant.
 */
export function poserLaCarte(session: SessionFaussaires, horloge: Horloge): SessionFaussaires {
  const etape = exigerPhase(session, 'nuit');
  if (etape.temps !== 'lecture') {
    throw new ErreurSession('ETAPE_INCORRECTE', 'télégramme déjà posé');
  }
  if (!etape.vu) {
    throw new ErreurSession('TELEGRAMME_PAS_VU');
  }
  return estDerniereNuit(session)
    ? passerAuSuivant(session, etape.joueur, horloge)
    : { ...session, etape: { ...etape, temps: 'confiance' } };
}

/**
 * Tout le monde fait le même geste. Celui d'un honnête ne change rien au jeu ; celui d'un faussaire
 * choisit de qui le prochain télégramme sera truqué.
 */
export function faireConfiance(
  session: SessionFaussaires,
  choix: number,
  horloge: Horloge,
): SessionFaussaires {
  const etape = exigerPhase(session, 'nuit');
  if (etape.temps !== 'confiance') {
    throw new ErreurSession('ETAPE_INCORRECTE', 'télégramme pas encore posé');
  }
  if (!joueursDeConfiance(session, etape.joueur).includes(choix)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  const nuit = session.nuits[session.nuits.length - 1];
  const nuits = [
    ...session.nuits.slice(0, -1),
    { ...nuit, confiances: avecLeChoix(nuit.confiances, etape.joueur, choix) },
  ];
  return passerAuSuivant({ ...session, nuits }, etape.joueur, horloge);
}

/** Tous les autres, sauf un faussaire démasqué : il ne lit plus de télégramme. */
export function joueursDeConfiance(session: SessionFaussaires, joueur: number): number[] {
  return joueursAuTelephone(session).filter((id) => id !== joueur);
}

/** Tous les autres, sauf ceux dont le camp est déjà connu. */
export function suspectsDe(session: SessionFaussaires, votant: number): number[] {
  const reveles = joueursReveles(session);
  return tousLesJoueurs(session).filter((id) => id !== votant && !reveles.includes(id));
}

/** Le débat est clos : le vote commence par le premier joueur de la tablée. */
export function passerAuVote(session: SessionFaussaires): SessionFaussaires {
  exigerPhase(session, 'debat');
  return { ...session, etape: { phase: 'vote', joueur: joueursAuTelephone(session)[0] } };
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
  const reveles = joueursReveles(session);
  if (vainqueur(session.faussaires, reveles) !== null) {
    return { ...session, etape: { phase: 'fin' } };
  }
  const nuit = nuitSuivante(
    session.configuration.prenoms.length,
    session.faussaires,
    reveles,
    session.nuits[session.nuits.length - 1].confiances,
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
