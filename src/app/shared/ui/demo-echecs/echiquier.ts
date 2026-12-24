/** Un échiquier à regarder : des positions et des coups décrits, sans arbitre. */

export type CampAuxEchecs = 'blancs' | 'noirs';
export type TypeDePiece = 'pion' | 'cavalier' | 'fou' | 'tour' | 'dame' | 'roi';

export type Colonne = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h';
export type Rangee = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Case = `${Colonne}${Rangee}`;

export interface PiecePosee {
  readonly type: TypeDePiece;
  readonly camp: CampAuxEchecs;
  /** Une pièce à suivre des yeux : elle porte un point, où qu'elle aille. */
  readonly marquee?: boolean;
}

/** Les cases occupées. */
export type Position = Readonly<Partial<Record<Case, PiecePosee>>>;

export const COLONNES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
/** De haut en bas : les blancs jouent du bas. */
export const RANGEES = [8, 7, 6, 5, 4, 3, 2, 1] as const;

/** Les pièces en notation FEN : majuscule pour les blancs, minuscule pour les noirs. */
const PIECES_FEN: Readonly<Record<string, TypeDePiece>> = {
  p: 'pion',
  n: 'cavalier',
  b: 'fou',
  r: 'tour',
  q: 'dame',
  k: 'roi',
};

export const POSITION_DE_DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

/** Lit le premier champ d'une notation FEN : les rangées de haut en bas, séparées par « / ». */
export function lirePosition(fen: string): Position {
  const rangees = fen.split('/');
  const position: Partial<Record<Case, PiecePosee>> = {};
  for (const [rang, rangee] of RANGEES.entries()) {
    let colonne = 0;
    for (const signe of rangees[rang] ?? '') {
      const type = PIECES_FEN[signe.toLowerCase()];
      if (type !== undefined && colonne < COLONNES.length) {
        const camp = signe === signe.toUpperCase() ? 'blancs' : 'noirs';
        position[`${COLONNES[colonne]}${rangee}`] = { type, camp };
      }
      colonne += type === undefined ? Number(signe) : 1;
    }
    if (colonne !== COLONNES.length) {
      throw new Error(`Position mal écrite : ${fen}`);
    }
  }
  return position;
}

/** La position une fois la pièce de `depart` posée en `arrivee` ; ce qui s'y trouvait est pris. */
export function deplacer(position: Position, depart: Case, arrivee: Case): Position {
  const { [depart]: piece, ...reste } = position;
  if (piece === undefined) {
    throw new Error(`Aucune pièce en ${depart}`);
  }
  return { ...reste, [arrivee]: piece };
}
