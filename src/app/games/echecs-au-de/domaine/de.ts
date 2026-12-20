import type { Piece } from './types';

/** Les six faces du dé, dans l'ordre où on les nomme. */
export const PIECES = [
  'pion',
  'cavalier',
  'fou',
  'tour',
  'dame',
  'roi',
] as const satisfies readonly Piece[];

export function estPiece(valeur: unknown): valeur is Piece {
  return PIECES.includes(valeur as Piece);
}

/**
 * Lance le dé : une pièce sur six, d'après `alea` (entre 0 inclus et 1 exclu, comme
 * `Math.random`). Un hasard hors bornes donne quand même l'une des six pièces.
 */
export function tirerPiece(alea: () => number): Piece {
  const valeur = alea();
  const face = Number.isFinite(valeur) ? Math.floor(valeur * PIECES.length) : 0;
  return PIECES[Math.min(PIECES.length - 1, Math.max(0, face))];
}
