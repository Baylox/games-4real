/** Ce que marque chaque joueur épargné par une explosion. */
export const POINTS_PAR_EXPLOSION_EVITEE = 1;

/** Ce que marque chaque joueur épargné à la dernière manche, avec « Dernière manche explosive ». */
export const POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE = 2;

/** Ce dont dépend la valeur d'une manche : la configuration de la partie suffit. */
export interface Bareme {
  readonly manches: number;
  /** Absent des parties lancées avant l'option : aucune manche ne vaut plus qu'une autre. */
  readonly derniereMancheExplosive?: boolean;
}

/** Ce que marque chaque épargné de la manche `manche` (à partir de 1). */
export function pointsParEpargne(manche: number, bareme?: Bareme): number {
  return bareme?.derniereMancheExplosive === true && manche === bareme.manches
    ? POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE
    : POINTS_PAR_EXPLOSION_EVITEE;
}

/** Points de la manche, joueur par joueur : tous marquent, sauf celui qui tenait le téléphone. */
export function pointsDeLaManche(
  nombreJoueurs: number,
  perdant: number,
  manche = 1,
  bareme?: Bareme,
): number[] {
  const points = pointsParEpargne(manche, bareme);
  return Array.from({ length: nombreJoueurs }, (_, joueur) => (joueur === perdant ? 0 : points));
}

/** Nombre de manches perdues par chaque joueur. `explosions` : le perdant de chaque manche. */
export function explosionsParJoueur(
  nombreJoueurs: number,
  explosions: readonly number[],
): number[] {
  return Array.from(
    { length: nombreJoueurs },
    (_, joueur) => explosions.filter((perdant) => perdant === joueur).length,
  );
}

/** Points de toute la partie, joueur par joueur, manche après manche. */
export function pointsDeLaPartie(
  nombreJoueurs: number,
  explosions: readonly number[],
  bareme?: Bareme,
): number[] {
  const totaux = new Array<number>(nombreJoueurs).fill(0);
  explosions.forEach((perdant, indice) => {
    pointsDeLaManche(nombreJoueurs, perdant, indice + 1, bareme).forEach((points, joueur) => {
      totaux[joueur] += points;
    });
  });
  return totaux;
}

/** Les joueurs qui ont le plus de points, dans l'ordre de la tablée. */
export function enTete(points: readonly number[]): number[] {
  const meilleur = Math.max(...points);
  return points.flatMap((total, joueur) => (total === meilleur ? [joueur] : []));
}
