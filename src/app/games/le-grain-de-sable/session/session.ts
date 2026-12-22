import {
  cibleDeLaManche,
  dureeDeLEssai,
  ECART_MAXIMUM,
  ecartDUnEssai,
  mancheEstPropre,
  NOMBRE_DE_MANCHES,
} from '../domaine/chrono';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { tirerQuestions } from '../domaine/questions';
import type { Alea, Configuration, Ecart, MancheJouee } from '../domaine/types';
import { dejaGagneeParLaTable } from '../domaine/verdict';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionGrain } from './types';

/** `questionsPosees` : celles que l'appareil a déjà données, à éviter tant qu'il en reste. */
export function demarrerSession(
  configuration: Configuration,
  questions: readonly string[],
  questionsPosees: readonly string[],
  alea: Alea,
): SessionGrain {
  validerConfiguration(configuration);
  const nombre = configuration.prenoms.length;
  return {
    version: VERSION_SESSION,
    configuration: { prenoms: [...configuration.prenoms] },
    saboteur: Math.floor(alea() * nombre),
    questions: tirerQuestions(questions, questionsPosees, nombre * NOMBRE_DE_MANCHES, alea),
    manchesJouees: [],
    votes: [],
    ...mancheNeuve(configuration, 1),
    etape: { phase: 'roles', vu: false },
  };
}

/** Le joueur en cours a affiché son rôle. */
export function voirRole(session: SessionGrain): SessionGrain {
  const { vu } = exigerPhase(session, 'roles');
  return vu ? session : { ...session, etape: { phase: 'roles', vu: true } };
}

/** Au suivant de lire son rôle ; après le dernier, le premier essai. */
export function joueurSuivant(session: SessionGrain): SessionGrain {
  exigerQueCeSoitVu(exigerPhase(session, 'roles').vu);
  return estLeDernier(session)
    ? { ...session, joueur: 0, etape: { phase: 'passage' } }
    : { ...session, joueur: session.joueur + 1, etape: { phase: 'roles', vu: false } };
}

/** « C’est moi » : le joueur à qui l'on a passé le téléphone voit la cible. */
export function cEstMoi(session: SessionGrain): SessionGrain {
  exigerPhase(session, 'passage');
  return { ...session, etape: { phase: 'essai', interrompu: false } };
}

export function partir(session: SessionGrain, maintenant: number): SessionGrain {
  exigerPhase(session, 'essai');
  return { ...session, etape: { phase: 'chrono', depart: maintenant, ecart: null } };
}

/**
 * « Stop » : l'écart est retenu, mais l'essai continue jusqu'au même moment pour tout le monde
 * (`finirLEssai`). Un second « Stop » ne change rien.
 */
export function arreter(session: SessionGrain, maintenant: number): SessionGrain {
  const etape = exigerPhase(session, 'chrono');
  if (etape.ecart !== null) {
    return session;
  }
  const ecart = ecartDUnEssai(maintenant - etape.depart, cibleDeLaManche(session.manche));
  return { ...session, etape: { ...etape, ecart } };
}

/** La durée de l'essai est passée : le joueur peut lire son écart. Avant, rien ne change. */
export function finirLEssai(session: SessionGrain, maintenant: number): SessionGrain {
  const { depart, ecart } = exigerPhase(session, 'chrono');
  if (maintenant - depart < dureeDeLEssai(cibleDeLaManche(session.manche))) {
    return session;
  }
  return avecEcart(session, ecart ?? ECART_MAXIMUM);
}

/**
 * L'écran a été quitté ou la page rechargée. Avant « Stop », l'essai est annulé et recommence ;
 * après, l'écart est gardé : on ne rejoue pas un essai raté. Hors du chrono, rien ne change.
 */
export function interrompre(session: SessionGrain): SessionGrain {
  if (session.etape.phase !== 'chrono') {
    return session;
  }
  const { ecart } = session.etape;
  return ecart === null
    ? { ...session, etape: { phase: 'essai', interrompu: true } }
    : avecEcart(session, ecart);
}

/** Le joueur en cours a affiché son écart. */
export function voirEcart(session: SessionGrain): SessionGrain {
  const { vu } = exigerPhase(session, 'ecart');
  return vu ? session : { ...session, etape: { phase: 'ecart', vu: true } };
}

/** Au suivant de compter ; après le dernier, les annonces, ou le bilan si la manche est propre. */
export function passerLeTelephone(session: SessionGrain): SessionGrain {
  exigerQueCeSoitVu(exigerPhase(session, 'ecart').vu);
  if (!estLeDernier(session)) {
    return { ...session, joueur: session.joueur + 1, etape: { phase: 'passage' } };
  }
  return mancheEstPropre(complets(session.ecarts))
    ? avecManche(session, null)
    : { ...session, joueur: premierAAnnoncer(session), etape: { phase: 'annonces' } };
}

/** Le joueur dit lequel des écarts de la liste est le sien. Il a le droit de mentir. */
export function annoncer(session: SessionGrain, ecart: Ecart): SessionGrain {
  exigerPhase(session, 'annonces');
  if (!session.ecarts.includes(ecart) || session.annonces[session.joueur] !== null) {
    throw new ErreurJeu('ANNONCE_INVALIDE');
  }
  const annonces = remplacer(session.annonces, session.joueur, ecart);
  return {
    ...session,
    annonces,
    joueur: toutesDonnees(annonces) ? session.joueur : voisin(session, 1),
  };
}

/** Efface la dernière annonce, mal entendue ou mal touchée. Sans annonce, rien ne change. */
export function corrigerLAnnonce(session: SessionGrain): SessionGrain {
  exigerPhase(session, 'annonces');
  if (session.annonces.every((annonce) => annonce === null)) {
    return session;
  }
  const joueur = toutesDonnees(session.annonces) ? session.joueur : voisin(session, -1);
  return { ...session, joueur, annonces: remplacer(session.annonces, joueur, null) };
}

export function comparerLesAnnonces(session: SessionGrain): SessionGrain {
  exigerPhase(session, 'annonces');
  if (!toutesDonnees(session.annonces)) {
    throw new ErreurSession('ANNONCES_INCOMPLETES');
  }
  return avecManche(session, complets(session.annonces));
}

/** Après le bilan : la fin si la table a déjà gagné, la manche suivante, ou le débat. */
export function continuer(session: SessionGrain): SessionGrain {
  exigerPhase(session, 'bilan');
  if (dejaGagneeParLaTable(session.manchesJouees)) {
    return { ...session, etape: { phase: 'fin' } };
  }
  if (session.manche >= NOMBRE_DE_MANCHES) {
    return { ...session, etape: { phase: 'debat' } };
  }
  return {
    ...session,
    ...mancheNeuve(session.configuration, session.manche + 1),
    etape: { phase: 'passage' },
  };
}

export function passerAuVote(session: SessionGrain): SessionGrain {
  exigerPhase(session, 'debat');
  return { ...session, joueur: 0, etape: { phase: 'vote' } };
}

/** Le joueur en cours désigne son suspect, jamais lui-même. Après le dernier vote, la fin. */
export function voter(session: SessionGrain, suspect: number): SessionGrain {
  exigerPhase(session, 'vote');
  const nombre = session.configuration.prenoms.length;
  if (
    !Number.isInteger(suspect) ||
    suspect < 0 ||
    suspect >= nombre ||
    suspect === session.joueur
  ) {
    throw new ErreurJeu('SUSPECT_INVALIDE');
  }
  const votes = [...session.votes, suspect];
  return estLeDernier(session)
    ? { ...session, votes, etape: { phase: 'fin' } }
    : { ...session, votes, joueur: session.joueur + 1 };
}

export function rejouer(
  session: SessionGrain,
  questions: readonly string[],
  questionsPosees: readonly string[],
  alea: Alea,
): SessionGrain {
  exigerPhase(session, 'fin');
  return demarrerSession(session.configuration, questions, questionsPosees, alea);
}

/** Position de celui qui annonce le premier : un autre à chaque manche. */
export function premierAAnnoncer(session: Pick<SessionGrain, 'manche' | 'configuration'>): number {
  return (session.manche - 1) % session.configuration.prenoms.length;
}

function mancheNeuve(
  { prenoms }: Configuration,
  manche: number,
): Pick<SessionGrain, 'manche' | 'joueur' | 'ecarts' | 'annonces'> {
  return {
    manche,
    joueur: 0,
    ecarts: prenoms.map(() => null),
    annonces: prenoms.map(() => null),
  };
}

function avecEcart(session: SessionGrain, ecart: Ecart): SessionGrain {
  return {
    ...session,
    ecarts: remplacer(session.ecarts, session.joueur, ecart),
    etape: { phase: 'ecart', vu: false },
  };
}

function avecManche(session: SessionGrain, annonces: MancheJouee['annonces']): SessionGrain {
  return {
    ...session,
    manchesJouees: [...session.manchesJouees, { ecarts: complets(session.ecarts), annonces }],
    etape: { phase: 'bilan' },
  };
}

function exigerQueCeSoitVu(vu: boolean): void {
  if (!vu) {
    throw new ErreurSession('SECRET_PAS_VU');
  }
}

function toutesDonnees(annonces: SessionGrain['annonces']): boolean {
  return !annonces.includes(null);
}

/** Les écarts d'une liste où il n'en manque plus. */
function complets(ecarts: readonly (Ecart | null)[]): Ecart[] {
  return ecarts.map((ecart) => ecart ?? ECART_MAXIMUM);
}

function remplacer<T>(liste: readonly T[], position: number, valeur: T): T[] {
  return liste.map((ancienne, id) => (id === position ? valeur : ancienne));
}

function estLeDernier(session: SessionGrain): boolean {
  return session.joueur === session.configuration.prenoms.length - 1;
}

function voisin(session: SessionGrain, pas: 1 | -1): number {
  const nombre = session.configuration.prenoms.length;
  return (session.joueur + pas + nombre) % nombre;
}
