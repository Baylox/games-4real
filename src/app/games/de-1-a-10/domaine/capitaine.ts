/** Le capitaine change à chaque manche, dans l'ordre de la tablée. `manche` : à partir de 1. */
export function capitaineDeLaManche(manche: number, nombreJoueurs: number): number {
  return (manche - 1) % nombreJoueurs;
}
