/** Ce que rapporte chaque papillote rejouée juste, à tout le monde. */
export const POINTS_PAR_PAPILLOTE_JUSTE = 1;

/** Ce que marque en plus le dernier joueur en lice, quand la manche s'arrête. */
export const POINTS_DU_DERNIER_EN_LICE = 3;

export interface BilanDeManche {
  /** Papillotes rejouées justes par chaque joueur dans la manche, dans l'ordre de la tablée. */
  readonly justes: readonly number[];
  /** Le dernier joueur en lice. */
  readonly dernier: number;
}

export function pointsDeLaManche({ justes, dernier }: BilanDeManche): number[] {
  return justes.map(
    (nombre, joueur) =>
      nombre * POINTS_PAR_PAPILLOTE_JUSTE + (joueur === dernier ? POINTS_DU_DERNIER_EN_LICE : 0),
  );
}

export function pointsDeLaPartie(
  nombreJoueurs: number,
  manches: readonly BilanDeManche[],
): number[] {
  const totaux = Array.from({ length: nombreJoueurs }, () => 0);
  for (const manche of manches) {
    pointsDeLaManche(manche).forEach((points, joueur) => {
      totaux[joueur] += points;
    });
  }
  return totaux;
}
