import { estUnGrain, mancheEstPropre } from './chrono';
import type { MancheJouee } from './types';

/** Manches où le saboteur doit poser lui-même un grain de sable. */
export const GRAINS_POUR_GAGNER = 2;

/** Manches propres qui font gagner la table aussitôt : le saboteur ne peut plus en rater deux. */
export const MANCHES_PROPRES_POUR_GAGNER = 2;

export type Issue =
  /** Le saboteur gagne : deux grains posés, et pas démasqué. */
  | 'echappe'
  /** La table gagne : le saboteur a strictement plus de voix que tout autre. */
  | 'demasque'
  /** La table gagne : le saboteur n'a pas posé ses deux grains. */
  | 'rate'
  /** La table gagne sans vote : deux manches propres. */
  | 'propre';

/** Nombre de manches où ce joueur a posé un grain de sable. */
export function grainsPoses(manches: readonly MancheJouee[], joueur: number): number {
  return manches.filter(({ ecarts }) => estUnGrain(ecarts[joueur])).length;
}

export function dejaGagneeParLaTable(manches: readonly MancheJouee[]): boolean {
  return (
    manches.filter(({ ecarts }) => mancheEstPropre(ecarts)).length >= MANCHES_PROPRES_POUR_GAGNER
  );
}

export function voixContre(votes: readonly number[], joueur: number): number {
  return votes.filter((suspect) => suspect === joueur).length;
}

/** À égalité de voix, le saboteur s'échappe. */
export function estDemasque(votes: readonly number[], saboteur: number): boolean {
  const contreLui = voixContre(votes, saboteur);
  return votes.every((_, joueur) => joueur === saboteur || voixContre(votes, joueur) < contreLui);
}

/** `votes` est vide quand la table a gagné avant le vote. */
export function issueDeLaPartie(
  manches: readonly MancheJouee[],
  votes: readonly number[],
  saboteur: number,
): Issue {
  if (dejaGagneeParLaTable(manches)) {
    return 'propre';
  }
  if (grainsPoses(manches, saboteur) < GRAINS_POUR_GAGNER) {
    return 'rate';
  }
  return estDemasque(votes, saboteur) ? 'demasque' : 'echappe';
}
