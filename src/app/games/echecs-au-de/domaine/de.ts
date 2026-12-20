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
  return parmi(PIECES, alea);
}

/**
 * Relance le dé quand la pièce tirée ne peut pas bouger : l'une des pièces pas encore écartées,
 * à chances égales (une sur cinq après le premier lancer). Relancer jusqu'à tomber sur une pièce
 * non écartée revient au même. Cinq pièces écartées donnent d'office la sixième ; les six, `null`.
 */
export function tirerUneAutrePiece(alea: () => number, ecartees: readonly Piece[]): Piece | null {
  const restantes = PIECES.filter((piece) => !ecartees.includes(piece));
  return restantes.length === 0 ? null : parmi(restantes, alea);
}

function parmi(pieces: readonly Piece[], alea: () => number): Piece {
  const valeur = alea();
  const face = Number.isFinite(valeur) ? Math.floor(valeur * pieces.length) : 0;
  return pieces[Math.min(pieces.length - 1, Math.max(0, face))];
}
