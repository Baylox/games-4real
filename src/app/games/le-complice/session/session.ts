import { tirerComplice } from '../domaine/complice';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import {
  bonnesReponses,
  NOMBRE_DE_CHOIX,
  questionsParManche,
  tirerQuestions,
} from '../domaine/questions';
import type { Alea, Configuration, Question } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionComplice } from './types';

export function demarrerSession(
  configuration: Configuration,
  questions: readonly Question[],
  questionsPosees: readonly string[],
  alea: Alea,
): SessionComplice {
  validerConfiguration(configuration);
  return {
    version: VERSION_SESSION,
    configuration: { ...configuration, prenoms: [...configuration.prenoms] },
    manchesJouees: [],
    ...nouvelleManche(
      configuration,
      1,
      questionsParManche(configuration.prenoms.length),
      questions,
      questionsPosees,
      alea,
    ),
  };
}

/** Le joueur en cours a affiché son rôle. */
export function voirRole(session: SessionComplice): SessionComplice {
  const etape = exigerPhase(session, 'roles');
  return etape.vu ? session : { ...session, etape: { ...etape, vu: true } };
}

/** Au suivant de lire son rôle ; après le dernier, le quiz commence par le premier joueur. */
export function joueurSuivant(session: SessionComplice): SessionComplice {
  const etape = exigerPhase(session, 'roles');
  if (!etape.vu) {
    throw new ErreurSession('ROLE_PAS_VU');
  }
  if (estLeDernier(session, etape.joueur)) {
    return { ...session, etape: { phase: 'quiz', joueur: 0, question: null } };
  }
  return { ...session, etape: { phase: 'roles', joueur: etape.joueur + 1, vu: false } };
}

/** Le joueur a pris le téléphone : la première question s'affiche. */
export function commencerLeQuiz(session: SessionComplice): SessionComplice {
  const etape = exigerPhase(session, 'quiz');
  if (etape.question !== null) {
    throw new ErreurSession('ETAPE_INCORRECTE', 'quiz déjà commencé');
  }
  return { ...session, etape: { ...etape, question: 0 } };
}

/**
 * `choix` : la place de la réponse touchée. Après la dernière question, le téléphone passe au
 * joueur suivant ; après le dernier joueur, les scores s'affichent.
 */
export function repondre(session: SessionComplice, choix: number): SessionComplice {
  const etape = exigerPhase(session, 'quiz');
  if (etape.question === null) {
    throw new ErreurSession('ETAPE_INCORRECTE', 'quiz pas encore commencé');
  }
  if (!Number.isInteger(choix) || choix < 0 || choix >= NOMBRE_DE_CHOIX) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  const { joueur, question } = etape;
  const reponses = session.reponses.map((siennes, id) =>
    id === joueur ? [...siennes, choix] : siennes,
  );
  if (question + 1 < session.questions.length) {
    return { ...session, reponses, etape: { ...etape, question: question + 1 } };
  }
  if (estLeDernier(session, joueur)) {
    return { ...session, reponses, etape: { phase: 'scores' } };
  }
  return { ...session, reponses, etape: { phase: 'quiz', joueur: joueur + 1, question: null } };
}

/** La table a vu les scores et discuté : le vote commence par le premier joueur. */
export function passerAuVote(session: SessionComplice): SessionComplice {
  exigerPhase(session, 'scores');
  return { ...session, etape: { phase: 'vote', joueur: 0 } };
}

/** Le joueur en cours désigne son suspect, jamais lui-même. Après le dernier vote, la révélation. */
export function voter(session: SessionComplice, suspect: number): SessionComplice {
  const etape = exigerPhase(session, 'vote');
  const nombre = session.configuration.prenoms.length;
  if (!Number.isInteger(suspect) || suspect < 0 || suspect >= nombre || suspect === etape.joueur) {
    throw new ErreurJeu('SUSPECT_INVALIDE');
  }
  const votes = [...session.votes, suspect];
  if (!estLeDernier(session, etape.joueur)) {
    return { ...session, votes, etape: { phase: 'vote', joueur: etape.joueur + 1 } };
  }
  const bonnes = session.reponses.map((siennes) => bonnesReponses(session.questions, siennes));
  return {
    ...session,
    votes,
    manchesJouees: [
      ...session.manchesJouees,
      { complice: session.complice, bonnesReponses: bonnes, votes },
    ],
    etape: { phase: 'revelation' },
  };
}

/**
 * Après la dernière manche, l'écran de fin ; sinon un nouveau complice et de nouvelles questions,
 * autant qu'à la manche d'avant : une partie reprise garde le nombre de questions de son début.
 */
export function mancheSuivante(
  session: SessionComplice,
  questions: readonly Question[],
  alea: Alea,
): SessionComplice {
  exigerPhase(session, 'revelation');
  if (session.manche >= session.configuration.manches) {
    return { ...session, etape: { phase: 'fin' } };
  }
  return {
    ...session,
    ...nouvelleManche(
      session.configuration,
      session.manche + 1,
      session.questions.length,
      questions,
      session.questionsPosees,
      alea,
    ),
  };
}

export function rejouer(
  session: SessionComplice,
  questions: readonly Question[],
  alea: Alea,
): SessionComplice {
  exigerPhase(session, 'fin');
  return demarrerSession(session.configuration, questions, session.questionsPosees, alea);
}

function nouvelleManche(
  configuration: Configuration,
  manche: number,
  nombreDeQuestions: number,
  questions: readonly Question[],
  questionsPosees: readonly string[],
  alea: Alea,
): Omit<SessionComplice, 'version' | 'configuration' | 'manchesJouees'> {
  const tirage = tirerQuestions(questions, questionsPosees, alea, nombreDeQuestions);
  const nombre = configuration.prenoms.length;
  return {
    manche,
    complice: tirerComplice(nombre, alea),
    questions: tirage.questions,
    questionsPosees: tirage.questionsPosees,
    reponses: Array.from({ length: nombre }, () => []),
    votes: [],
    etape: { phase: 'roles', joueur: 0, vu: false },
  };
}

function estLeDernier(session: SessionComplice, joueur: number): boolean {
  return joueur === session.configuration.prenoms.length - 1;
}
