import type { AncienneSerieDeCibles } from './types';

/** Les cibles, dans l'ordre des manches : après la dernière, on recommence à la première. */
export const CIBLES = [10, 15, 20] as const;

/**
 * Les cibles de l'ancienne série « petits », retirée : seules les parties enregistrées avec elle
 * les suivent encore, jusqu'à leur fin.
 */
const CIBLES_DE_L_ANCIENNE_SERIE_PETITS = [6, 8, 10] as const;

/**
 * La cible de la manche `manche`, comptée à partir de 1 : 10, 15, 20, puis 10, 15… `ancienneSerie`
 * : le choix des cibles d'une partie enregistrée avant son retrait.
 */
export function cibleDeLaManche(
  manche: number,
  ancienneSerie: AncienneSerieDeCibles | undefined,
): number {
  const cibles = ancienneSerie === 'petits' ? CIBLES_DE_L_ANCIENNE_SERIE_PETITS : CIBLES;
  return cibles[(manche - 1) % cibles.length];
}
