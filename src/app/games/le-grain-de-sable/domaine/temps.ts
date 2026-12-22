/** Temps pendant lequel le chrono s'affiche après « Partir », avant de se cacher. */
export const DUREE_VISIBLE_EN_MS = 3_000;

/**
 * Le temps écoulé, en centièmes de seconde, arrondi au plus près. `depart` et `arret` viennent de
 * la même horloge, en millisecondes. Une horloge qui aurait reculé donne zéro, jamais un temps
 * négatif.
 */
export function mesurer(depart: number, arret: number): number {
  return Math.max(0, Math.round((arret - depart) / 10));
}
