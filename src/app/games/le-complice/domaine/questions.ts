import { ErreurJeu } from './erreurs';
import type { Alea, Question, QuestionPosee } from './types';

/** Les mêmes questions pour toute la table, dans une manche. */
export const QUESTIONS_PAR_MANCHE = 5;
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

/**
 * Tire les questions d'une manche, jamais posées tant qu'il en reste assez. Quand il n'en reste
 * plus assez, les dernières nouvelles sont posées, complétées par d'anciennes qui n'étaient pas de
 * la manche d'avant, et l'historique repart de ces questions-là.
 */
export function tirerQuestions(
  questions: readonly Question[],
  dejaPosees: readonly string[],
  alea: Alea,
): TirageDeQuestions {
  if (questions.length < QUESTIONS_PAR_MANCHE) {
    throw new ErreurJeu('PAS_ASSEZ_DE_QUESTIONS');
  }
  const nouvelles = questions.filter((question) => !dejaPosees.includes(question.question));
  if (nouvelles.length >= QUESTIONS_PAR_MANCHE) {
    const tirees = melanger(nouvelles, alea).slice(0, QUESTIONS_PAR_MANCHE);
    return {
      questions: tirees.map((question) => poserQuestion(question, alea)),
      questionsPosees: [...dejaPosees, ...tirees.map((question) => question.question)],
    };
  }
  const manquantes = QUESTIONS_PAR_MANCHE - nouvelles.length;
  const recentes = dejaPosees.slice(-QUESTIONS_PAR_MANCHE);
  const anciennes = questions.filter((question) => !nouvelles.includes(question));
  const pasRecentes = anciennes.filter((question) => !recentes.includes(question.question));
  const reserve = pasRecentes.length >= manquantes ? pasRecentes : anciennes;
  const tirees = melanger([...nouvelles, ...melanger(reserve, alea).slice(0, manquantes)], alea);
  return {
    questions: tirees.map((question) => poserQuestion(question, alea)),
    questionsPosees: tirees.map((question) => question.question),
  };
}

/** Nombre de réponses données à la place de la bonne. `reponses` : le choix fait à chaque question. */
export function bonnesReponses(
  questions: readonly QuestionPosee[],
  reponses: readonly number[],
): number {
  return reponses.filter((choix, rang) => questions[rang]?.bonne === choix).length;
}
