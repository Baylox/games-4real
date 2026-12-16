import type { Alea } from './types';

/** Le complice de la manche, tiré au hasard parmi tous les joueurs, à chaque manche. */
export function tirerComplice(nombreJoueurs: number, alea: Alea): number {
  return Math.floor(alea() * nombreJoueurs);
}
