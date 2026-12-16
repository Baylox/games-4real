import { estPile } from './temps';

/** Les points du plus proche de la cible, du deuxième et du troisième. Les suivants ne marquent rien. */
export const POINTS_PAR_RANG = [3, 2, 1] as const;

/** Ce que marque en plus un « pile ». */
export const POINTS_DU_PILE = 3;

export interface PlaceDansLaManche {
  /** 1 pour le plus proche. Des ex æquo ont le même rang, et le rang suivant est sauté. */
  readonly rang: number;
  readonly points: number;
  readonly pile: boolean;
}

/**
 * Classe la manche d'après l'écart de chacun à la cible, en centièmes, dans l'ordre de la tablée.
 * Le rang d'un joueur, c'est 1 plus le nombre de joueurs strictement plus proches que lui.
 */
export function classerLaManche(ecarts: readonly number[]): PlaceDansLaManche[] {
  return ecarts.map((ecart) => {
    const rang = 1 + ecarts.filter((autre) => autre < ecart).length;
    const pile = estPile(ecart);
    return {
      rang,
      points: (POINTS_PAR_RANG[rang - 1] ?? 0) + (pile ? POINTS_DU_PILE : 0),
      pile,
    };
  });
}

/** Le total de chaque joueur, d'après les écarts de chaque manche jouée. */
export function pointsDeLaPartie(
  nombreJoueurs: number,
  ecartsDesManches: readonly (readonly number[])[],
): number[] {
  const totaux = Array.from({ length: nombreJoueurs }, () => 0);
  for (const ecarts of ecartsDesManches) {
    classerLaManche(ecarts).forEach(({ points }, joueur) => {
      totaux[joueur] += points;
    });
  }
  return totaux;
}
