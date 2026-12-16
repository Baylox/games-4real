import type { Question } from './types';

export interface FamilleDeQuestions {
  readonly id: string;
  readonly nom: string;
  readonly questions: readonly Question[];
}

/**
 * Les questions à tirer : celles des familles cochées, dans l'ordre des familles. Sans familles
 * dans la configuration (session enregistrée avant leur arrivée), toutes comptent. Si aucune des
 * familles retenues n'existe plus, toutes les questions reviennent plutôt qu'une partie bloquée.
 */
export function questionsDesFamilles(
  familles: readonly FamilleDeQuestions[],
  cochees: readonly string[] | undefined,
): Question[] {
  const toutes = familles.flatMap((famille) => famille.questions);
  if (cochees === undefined) {
    return toutes;
  }
  if (cochees.length === 0) {
    return [];
  }
  const retenues = familles
    .filter((famille) => cochees.includes(famille.id))
    .flatMap((famille) => famille.questions);
  return retenues.length > 0 ? retenues : toutes;
}

/** On mémorise les familles décochées : une famille ajoutée plus tard arrive cochée. */
export function famillesCochees(toutes: readonly string[], ecartees: readonly string[]): string[] {
  return toutes.filter((id) => !ecartees.includes(id));
}

export function famillesEcartees(toutes: readonly string[], cochees: readonly string[]): string[] {
  return toutes.filter((id) => !cochees.includes(id));
}
