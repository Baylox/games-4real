import { melanger } from '../../intrus/domaine/hasard';
import { ErreurJeu } from './erreurs';
import type { Alea } from './types';

/**
 * Les questions d'une partie, une par essai : celle que le joueur lit à la table avant de compter.
 * D'abord celles qui n'ont pas encore été posées sur l'appareil, puis les anciennes.
 */
export function tirerQuestions(
  questions: readonly string[],
  dejaPosees: readonly string[],
  nombre: number,
  alea: Alea,
): string[] {
  if (questions.length < nombre) {
    throw new ErreurJeu('PAS_ASSEZ_DE_QUESTIONS');
  }
  const nouvelles = questions.filter((question) => !dejaPosees.includes(question));
  const anciennes = questions.filter((question) => dejaPosees.includes(question));
  return [...melanger(nouvelles, alea), ...melanger(anciennes, alea)].slice(0, nombre);
}
