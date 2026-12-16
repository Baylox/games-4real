/** Les cibles, dans l'ordre des manches : après la dernière, on recommence à la première. */
export const CIBLES_EN_SECONDES = [10, 15, 20] as const;

/** La cible de la manche `manche`, comptée à partir de 1 : 10, 15, 20, puis 10, 15… */
export function cibleDeLaManche(manche: number): number {
  return CIBLES_EN_SECONDES[(manche - 1) % CIBLES_EN_SECONDES.length];
}
