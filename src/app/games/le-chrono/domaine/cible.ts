import type { SerieDeCibles } from './types';

/**
 * Les cibles de chaque série, dans l'ordre des manches : après la dernière, on recommence à la
 * première. « Pour les petits » raccourcit le compte, pour les plus jeunes.
 */
export const CIBLES_PAR_SERIE = {
  habituelles: [10, 15, 20],
  petits: [6, 8, 10],
} as const satisfies Readonly<Record<SerieDeCibles, readonly number[]>>;

/**
 * La cible de la manche `manche`, comptée à partir de 1 : 10, 15, 20, puis 10, 15… Une partie
 * enregistrée avant le choix des cibles n'a pas de série : elle suit les cibles habituelles.
 */
export function cibleDeLaManche(manche: number, serie: SerieDeCibles | undefined): number {
  const cibles = CIBLES_PAR_SERIE[serie ?? 'habituelles'];
  return cibles[(manche - 1) % cibles.length];
}
