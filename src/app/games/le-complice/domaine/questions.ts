import { ErreurJeu } from './erreurs';
import type { Alea, Question, QuestionPosee } from './types';

/** Les mêmes questions pour toute la table, dans une manche. */
export const QUESTIONS_PAR_MANCHE = 5;
/** À partir de ce nombre de joueurs, une manche compte moins de questions : la table attend moins. */
export const JOUEURS_D_UNE_GRANDE_TABLE = 7;
export const QUESTIONS_PAR_MANCHE_A_UNE_GRANDE_TABLE = 3;
export const NOMBRE_DE_CHOIX = 3;

export interface TirageDeQuestions {
  readonly questions: readonly QuestionPosee[];
  /** L'historique à garder sur l'appareil, questions tirées comprises. */
  readonly questionsPosees: readonly string[];
}

/** Mélange de Fisher-Yates : une copie, la liste reçue reste telle quelle. */
export function melanger<T>(liste: readonly T[], alea: Alea): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/** La question avec ses choix dans un ordre tiré au hasard. */
export function poserQuestion(question: Question, alea: Alea): QuestionPosee {
  const choix = melanger(question.choix, alea);
  return { question: question.question, choix, bonne: choix.indexOf(question.reponse) };
}

/** Le nombre de questions d'une manche pour ce nombre de joueurs. */
export function questionsParManche(nombreDeJoueurs: number): number {
  return nombreDeJoueurs >= JOUEURS_D_UNE_GRANDE_TABLE
    ? QUESTIONS_PAR_MANCHE_A_UNE_GRANDE_TABLE
    : QUESTIONS_PAR_MANCHE;
}

/**
 * Tire les `nombre` questions d'une manche, jamais posées tant qu'il en reste assez. Quand il n'en reste
 * plus assez, les dernières nouvelles sont posées, complétées par d'anciennes qui n'étaient pas de
 * la manche d'avant, et l'historique de la liste repart de ces questions-là. Les énoncés de
 * l'historique absents de la liste (autres familles, questions retirées) y restent.
 */
export function tirerQuestions(
  questions: readonly Question[],
  dejaPosees: readonly string[],
  alea: Alea,
  nombre: number = QUESTIONS_PAR_MANCHE,
): TirageDeQuestions {
  if (questions.length < nombre) {
    throw new ErreurJeu('PAS_ASSEZ_DE_QUESTIONS');
  }
  const nouvelles = questions.filter((question) => !dejaPosees.includes(question.question));
  if (nouvelles.length >= nombre) {
    const tirees = melanger(nouvelles, alea).slice(0, nombre);
    return {
      questions: tirees.map((question) => poserQuestion(question, alea)),
      questionsPosees: [...dejaPosees, ...tirees.map((question) => question.question)],
    };
  }
  const manquantes = nombre - nouvelles.length;
  const enoncesDeLaListe = new Set(questions.map((question) => question.question));
  const horsListe = dejaPosees.filter((enonce) => !enoncesDeLaListe.has(enonce));
  const recentes = dejaPosees.filter((enonce) => enoncesDeLaListe.has(enonce)).slice(-nombre);
  const anciennes = questions.filter((question) => !nouvelles.includes(question));
  const pasRecentes = anciennes.filter((question) => !recentes.includes(question.question));
  const reserve = pasRecentes.length >= manquantes ? pasRecentes : anciennes;
  const tirees = melanger([...nouvelles, ...melanger(reserve, alea).slice(0, manquantes)], alea);
  return {
    questions: tirees.map((question) => poserQuestion(question, alea)),
    questionsPosees: [...horsListe, ...tirees.map((question) => question.question)],
  };
}

/** Nombre de réponses données à la place de la bonne. `reponses` : le choix fait à chaque question. */
export function bonnesReponses(
  questions: readonly QuestionPosee[],
  reponses: readonly number[],
): number {
  return reponses.filter((choix, rang) => questions[rang]?.bonne === choix).length;
}
