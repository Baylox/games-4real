import type {
  Ajout,
  CodeErreur as CodeErreurPendule,
  Joueur,
  Minutes,
} from '../../la-pendule/domaine/types';

export type { Ajout, Joueur, Minutes };

export type Alea = () => number;

/** Les pièces qui vont par deux et peuvent former une paire. */
export type Piece = 'tour' | 'fou' | 'cavalier';

/** Une accusation chacun ; deux pour un joueur choisi, en cas de grand écart de niveau. */
export type NombreAccusations = 1 | 2;

export interface Configuration {
  /** Les deux joueurs : celui qui a les blancs, puis celui qui a les noirs. */
  readonly prenoms: readonly string[];
  /** « Avec la pendule » : chacun a son temps. Sinon, la partie se joue sans limite de temps. */
  readonly avecPendule: boolean;
  /** Le temps de chacun, en minutes, dans le même ordre que `prenoms`, s'il y a la pendule. */
  readonly minutes: readonly Minutes[];
  readonly ajout: Ajout;
  /** Les accusations de chacun, dans le même ordre que `prenoms`. */
  readonly accusations: readonly NombreAccusations[];
}

export type CodeErreur =
  | CodeErreurPendule
  | 'ACCUSATIONS_INVALIDES'
  | 'HORS_DE_SON_TOUR'
  | 'DEUX_PRISES_AU_PLUS'
  | 'PLUS_D_ACCUSATION'
  | 'PAIRE_DEJA_CONNUE';
