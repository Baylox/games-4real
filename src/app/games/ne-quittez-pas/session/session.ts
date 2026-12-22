import { entierAleatoire } from '../../intrus/domaine/hasard';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { partageDeLaNuit } from '../domaine/partage';
import { memePaire, ranger, tirerNouveaux, tirerTuyau, tirerVoleurs } from '../domaine/tirage';
import type { Accusation, Alea, Configuration, Paire, Tuyau } from '../domaine/types';
import { issueDuCompte } from '../domaine/verdict';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import {
  DERNIER_ECRAN,
  VERSION_SESSION,
  type Etape,
  type Fiche,
  type Listes,
  type SessionNuit,
} from './types';

export function demarrerSession(
  configuration: Configuration,
  listes: Listes,
  dejaVus: Listes,
  alea: Alea,
): SessionNuit {
  validerConfiguration(configuration);
  const nombre = configuration.prenoms.length;
  const { sieges, voleurs, appels } = partageDeLaNuit(nombre);
  return {
    version: VERSION_SESSION,
    configuration: { prenoms: [...configuration.prenoms] },
    voleurs: tirerVoleurs(sieges, voleurs, alea),
    premier: entierAleatoire(nombre, alea),
    fiches: tirerFiches(appels, listes, dejaVus, alea),
    appels: [],
    repondeur: null,
    accuses: null,
    etape: { phase: 'cartes', joueur: 0, vu: false },
  };
}

function tirerFiches(appels: number, listes: Listes, dejaVus: Listes, alea: Alea): Fiche[] {
  const questions = tirerNouveaux(listes.questions, dejaVus.questions, 2 * appels, alea);
  const reactions = tirerNouveaux(listes.reactions, dejaVus.reactions, appels, alea);
  const jeux = tirerNouveaux(listes.jeux, dejaVus.jeux, appels, alea);
  return jeux.map((texte, appel) => ({
    questions: [questions[2 * appel], questions[2 * appel + 1], reactions[appel]],
    jeu: { question: alea() < 0.5 ? 0 : 1, texte },
  }));
}

/** Le joueur en cours a retourné sa carte. */
export function voirLaCarte(session: SessionNuit): SessionNuit {
  const etape = exigerPhase(session, 'cartes');
  return etape.vu ? session : vers(session, { ...etape, vu: true });
}

/** Carte lue : au suivant, ou à l'annonce de la nuit. */
export function passerLaCarte(session: SessionNuit): SessionNuit {
  const { joueur, vu } = exigerPhase(session, 'cartes');
  if (!vu) {
    throw new ErreurSession('CARTE_PAS_VUE');
  }
  return vers(
    session,
    joueur === session.configuration.prenoms.length - 1
      ? { phase: 'annonce' }
      : { phase: 'cartes', joueur: joueur + 1, vu: false },
  );
}

export function commencerLaNuit(session: SessionNuit): SessionNuit {
  exigerPhase(session, 'annonce');
  return vers(session, { phase: 'sonnerie', joueur: session.premier, tirage: true });
}

export function decrocher(session: SessionNuit, alea: Alea): SessionNuit {
  const { joueur } = exigerPhase(session, 'sonnerie');
  const { sieges } = partageDeLaNuit(session.configuration.prenoms.length);
  const tuyau = tirerTuyau(session.voleurs, sieges, joueur, pairesSorties(session), alea);
  return {
    ...session,
    appels: [...session.appels, { joueur, tuyau, recit: null }],
    etape: { phase: 'appel', ecran: 0 },
  };
}

/** Écran suivant de l'appel, au rythme de celui qui tient le téléphone. */
export function avancerLAppel(session: SessionNuit): SessionNuit {
  const { ecran } = exigerPhase(session, 'appel');
  return vers(
    session,
    ecran === DERNIER_ECRAN ? { phase: 'recit' } : { phase: 'appel', ecran: ecran + 1 },
  );
}

/** Il a raccroché, mais il a oublié le tuyau. */
export function relireLeTuyau(session: SessionNuit): SessionNuit {
  exigerPhase(session, 'recit');
  return vers(session, { phase: 'appel', ecran: DERNIER_ECRAN });
}

/** Les paires que personne ne peut plus raconter : celles que la table a déjà entendues. */
export function pairesRacontees(session: SessionNuit): Paire[] {
  return [
    ...session.appels.flatMap(({ recit }) => (recit === null ? [] : [recit.paire])),
    ...(session.repondeur === null ? [] : [session.repondeur.paire]),
  ];
}

const pairesSorties = (session: SessionNuit): Paire[] => [
  ...session.appels.map(({ tuyau }) => tuyau.paire),
  ...pairesRacontees(session),
];

/**
 * Ce que dit celui qui vient de raccrocher, vrai ou faux. Rien n'est refusé à un seul camp : un vrai
 * tuyau ne parle jamais d'une paire déjà racontée, donc ce refus-là ne trahit personne.
 */
export function raconter(session: SessionNuit, recit: Tuyau, alea: Alea): SessionNuit {
  exigerPhase(session, 'recit');
  const nombre = session.configuration.prenoms.length;
  const { sieges, repondeur } = partageDeLaNuit(nombre);
  const dernier = session.appels.length - 1;
  const [un, deux] = recit.paire;
  const { joueur } = session.appels[dernier];
  if (un === deux || recit.paire.some((id) => id === joueur || !(id >= 0 && id < sieges))) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  if (pairesRacontees(session).some((paire) => memePaire(paire, recit.paire))) {
    throw new ErreurJeu('PAIRE_DEJA_SORTIE');
  }
  const suite: SessionNuit = {
    ...session,
    appels: session.appels.map((appel, rang) =>
      rang === dernier
        ? { ...appel, recit: { paire: ranger(recit.paire), memeCamp: recit.memeCamp } }
        : appel,
    ),
  };
  if (suite.appels.length === suite.fiches.length) {
    return vers(suite, { phase: 'aube' });
  }
  if (repondeur && suite.appels.length === 2) {
    return {
      ...suite,
      repondeur: tirerTuyau(suite.voleurs, sieges, null, pairesSorties(suite), alea),
      etape: { phase: 'repondeur' },
    };
  }
  return vers(suite, { phase: 'debat' });
}

export function passerLeRepondeur(session: SessionNuit): SessionNuit {
  exigerPhase(session, 'repondeur');
  return vers(session, { phase: 'debat' });
}

export function passerALaDesignation(session: SessionNuit): SessionNuit {
  exigerPhase(session, 'debat');
  return vers(session, { phase: 'designation' });
}

/** Les joueurs qui n'ont pas encore décroché. Le dormeur n'en fait jamais partie. */
export function peuventDecrocher(session: SessionNuit): number[] {
  const appeles = ontDecroche(session);
  return session.configuration.prenoms.map((_, id) => id).filter((id) => !appeles.includes(id));
}

export const ontDecroche = (session: SessionNuit): number[] =>
  session.appels.map(({ joueur }) => joueur);

export function designer(session: SessionNuit, joueur: number): SessionNuit {
  exigerPhase(session, 'designation');
  exigerParmi([joueur], peuventDecrocher(session));
  return vers(session, { phase: 'sonnerie', joueur, tirage: false });
}

/** Égalité des doigts pointés : le téléphone tire au sort entre les ex æquo. */
export function departager(
  session: SessionNuit,
  exAequo: readonly number[],
  alea: Alea,
): SessionNuit {
  exigerPhase(session, 'designation');
  exigerParmi(exAequo, peuventDecrocher(session));
  if (exAequo.length < 2) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  const joueur = exAequo[entierAleatoire(exAequo.length, alea)];
  return vers(session, { phase: 'sonnerie', joueur, tirage: true });
}

/** Un doigt a glissé, ou la table veut encore parler. Un tirage au sort, lui, ne se refait pas. */
export function revenirEnArriere(session: SessionNuit): SessionNuit {
  const etape = exigerPhase(session, 'sonnerie', 'designation', 'accuses');
  if (etape.phase === 'designation') {
    return vers(session, { phase: 'debat' });
  }
  if (etape.phase === 'accuses') {
    return vers(session, { phase: 'accusation', tour: etape.tour });
  }
  if (etape.tirage) {
    throw new ErreurSession('PHASE_INCORRECTE', 'le tirage au sort est fait');
  }
  return vers(session, { phase: 'designation' });
}

export function compterLesTableaux(session: SessionNuit): SessionNuit {
  exigerPhase(session, 'aube');
  return vers(session, { phase: 'compte' });
}

/** Rien ou tout a disparu : la partie est jouée. Sinon, il faut accuser. */
export function passerApresLeCompte(session: SessionNuit): SessionNuit {
  exigerPhase(session, 'compte');
  return vers(
    session,
    issueDuCompte(session.voleurs, ontDecroche(session)).decide
      ? { phase: 'nuit', appel: 0 }
      : { phase: 'accusation', tour: 1 },
  );
}

export function passerAuxAccuses(session: SessionNuit): SessionNuit {
  const { tour } = exigerPhase(session, 'accusation');
  return vers(session, { phase: 'accuses', tour });
}

/** Autant de personnes que de tableaux volés, parmi celles qui ont décroché. */
export function accuser(session: SessionNuit, accuses: readonly number[]): SessionNuit {
  exigerPhase(session, 'accuses');
  const appeles = ontDecroche(session);
  exigerParmi(accuses, appeles);
  if (accuses.length !== issueDuCompte(session.voleurs, appeles).vols) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  return rejouerLaNuit(
    session,
    [...accuses].sort((a, b) => a - b),
  );
}

/** Première égalité : on débat encore. Seconde : la bande s'échappe. */
export function egaliteALAccusation(session: SessionNuit): SessionNuit {
  const { tour } = exigerPhase(session, 'accuses');
  return tour === 1
    ? vers(session, { phase: 'accusation', tour: 2 })
    : rejouerLaNuit(session, 'egalite');
}

export function poursuivreLeRecit(session: SessionNuit): SessionNuit {
  const { appel } = exigerPhase(session, 'nuit');
  return vers(
    session,
    appel === session.appels.length - 1 ? { phase: 'fin' } : { phase: 'nuit', appel: appel + 1 },
  );
}

/** Quelqu'un a oublié sa carte : la table s'interrompt, sans perdre le fil. */
export function relireUneCarte(session: SessionNuit): SessionNuit {
  const retour = exigerPhase(session, 'annonce', 'debat', 'accusation');
  return vers(session, { phase: 'relecture', retour, joueur: null });
}

export function choisirLaCarteARelire(session: SessionNuit, joueur: number): SessionNuit {
  const etape = exigerPhase(session, 'relecture');
  exigerParmi(
    [joueur],
    session.configuration.prenoms.map((_, id) => id),
  );
  return vers(session, { ...etape, joueur });
}

export function reprendre(session: SessionNuit): SessionNuit {
  return vers(session, exigerPhase(session, 'relecture').retour);
}

export function rejouer(
  session: SessionNuit,
  listes: Listes,
  dejaVus: Listes,
  alea: Alea,
): SessionNuit {
  exigerPhase(session, 'fin');
  return demarrerSession(session.configuration, listes, dejaVus, alea);
}

function rejouerLaNuit(session: SessionNuit, accuses: Accusation): SessionNuit {
  return { ...session, accuses, etape: { phase: 'nuit', appel: 0 } };
}

function vers(session: SessionNuit, etape: Etape): SessionNuit {
  return { ...session, etape };
}

function exigerParmi(choix: readonly number[], possibles: readonly number[]): void {
  if (new Set(choix).size !== choix.length || choix.some((id) => !possibles.includes(id))) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
}
