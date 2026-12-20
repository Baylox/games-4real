/** 0 pour le joueur qui a les blancs, 1 pour celui qui a les noirs. */
export type Joueur = 0 | 1;

/** Les six faces du dé. */
export type Piece = 'pion' | 'cavalier' | 'fou' | 'tour' | 'dame' | 'roi';

export interface Configuration {
  /** Les deux joueurs : celui qui a les blancs, puis celui qui a les noirs. */
  readonly prenoms: readonly string[];
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'DEUX_JOUEURS_ATTENDUS'
  | 'PRENOM_VIDE'
  | 'MEME_JOUEUR';
