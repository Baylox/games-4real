import donnees from '../data/questions.json';
import { questionsDesFamilles, type FamilleDeQuestions } from '../domaine/familles';
import type { Configuration, Question } from '../domaine/types';

export const FAMILLES_COMPLICE: readonly FamilleDeQuestions[] = donnees.familles;

export const QUESTIONS_COMPLICE: readonly Question[] = FAMILLES_COMPLICE.flatMap(
  (famille) => famille.questions,
);

/** Les questions que la partie peut tirer : celles des familles cochées dans sa configuration. */
export function questionsAJouer(configuration: Configuration): Question[] {
  return questionsDesFamilles(FAMILLES_COMPLICE, configuration.familles);
}
