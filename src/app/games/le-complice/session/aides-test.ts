import { configuration, figer, mulberry32, QUESTIONS } from '../domaine/aides-test';
import type { Alea, Configuration, QuestionPosee } from '../domaine/types';
import {
  commencerLeQuiz,
  demarrerSession,
  joueurSuivant,
  mancheSuivante,
  passerAuVote,
  repondre,
  voirRole,
  voter,
} from './session';
import type { SessionComplice } from './types';

export function demarrer(
  surcharge: Partial<Configuration> = {},
  alea: Alea = mulberry32(1),
  questionsPosees: readonly string[] = [],
): SessionComplice {
  return figer(demarrerSession(configuration(surcharge), QUESTIONS, questionsPosees, alea));
}

/** Le téléphone fait le tour : chacun lit son rôle et le passe. */
export function lireLesRoles(session: SessionComplice = demarrer()): SessionComplice {
  let courante = session;
  while (courante.etape.phase === 'roles') {
    courante = figer(joueurSuivant(figer(voirRole(courante))));
  }
  return courante;
}

/** Le choix d'un joueur à une question ; par défaut, toujours la bonne réponse. */
export type Choisir = (joueur: number, rang: number, question: QuestionPosee) => number;

export const toujoursJuste: Choisir = (_joueur, _rang, question) => question.bonne;

/** Une réponse fausse à cette question. */
export const fausse = (question: QuestionPosee): number => (question.bonne + 1) % 3;

/** Chacun répond aux cinq questions, du premier joueur au dernier. */
export function repondreAuQuiz(
  session: SessionComplice = lireLesRoles(),
  choisir: Choisir = toujoursJuste,
): SessionComplice {
  let courante = session;
  while (courante.etape.phase === 'quiz') {
    const { joueur, question } = courante.etape;
    courante =
      question === null
        ? figer(commencerLeQuiz(courante))
        : figer(repondre(courante, choisir(joueur, question, courante.questions[question])));
  }
  return courante;
}

export function auVote(session: SessionComplice = repondreAuQuiz()): SessionComplice {
  return figer(passerAuVote(session));
}

/** Chacun désigne son suspect ; par défaut, tout le monde désigne le complice (et lui, son voisin). */
export function voterTous(
  session: SessionComplice = auVote(),
  designer: (joueur: number) => number = (joueur) =>
    joueur === session.complice
      ? (joueur + 1) % session.configuration.prenoms.length
      : session.complice,
): SessionComplice {
  let courante = session;
  while (courante.etape.phase === 'vote') {
    courante = figer(voter(courante, designer(courante.etape.joueur)));
  }
  return courante;
}

/** Joue une manche entière, jusqu'à la révélation. */
export function jouerLaManche(session: SessionComplice = demarrer()): SessionComplice {
  return voterTous(auVote(repondreAuQuiz(lireLesRoles(session))));
}

export function suivante(session: SessionComplice, alea: Alea = mulberry32(3)): SessionComplice {
  return figer(mancheSuivante(session, QUESTIONS, alea));
}

export function jouerJusquALaFin(
  session: SessionComplice = demarrer(),
  alea: Alea = mulberry32(4),
): SessionComplice {
  let courante = session;
  while (courante.etape.phase !== 'fin') {
    courante = suivante(jouerLaManche(courante), alea);
  }
  return courante;
}
