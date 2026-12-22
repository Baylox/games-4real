import { estRempli } from './contrats';
import type { MancheJouee, Objectif, Verdict } from './types';

/** Un contrat est réussi s'il est rempli et que personne ne l'a deviné. */
export function verdicts({ contrats, plis, accusations }: MancheJouee): Verdict[] {
  return contrats.map((contrat, joueur) => {
    if (!estRempli(contrat, joueur, plis, contrats.length)) {
      return 'rate';
    }
    const devine = accusations.some(
      (accusation) => accusation.cible === joueur && accusation.contrat === contrat,
    );
    return devine ? 'decouvert' : 'reussi';
  });
}

/** Le nombre de manches réussies par chaque joueur. */
export function manchesReussies(manches: readonly MancheJouee[], nombre: number): number[] {
  const parManche = manches.map(verdicts);
  return Array.from(
    { length: nombre },
    (_, id) => parManche.filter((verdict) => verdict[id] === 'reussi').length,
  );
}

/** Le nombre de manches après lequel la partie s'arrête quoi qu'il arrive. */
export function mancheLaPlusLongue(objectif: Objectif): number {
  return objectif * 3;
}

/** Terminée dès qu'un joueur est seul en tête avec assez de manches, ou à la dernière possible. */
export function estTerminee(
  reussies: readonly number[],
  manchesJouees: number,
  objectif: Objectif,
): boolean {
  return (
    manchesJouees >= mancheLaPlusLongue(objectif) ||
    (Math.max(...reussies) >= objectif && gagnants(reussies).length === 1)
  );
}

/** Les joueurs en tête ; personne si aucune manche n'a été réussie. */
export function gagnants(reussies: readonly number[]): number[] {
  const meilleur = Math.max(...reussies);
  return meilleur === 0 ? [] : reussies.flatMap((nombre, id) => (nombre === meilleur ? [id] : []));
}
