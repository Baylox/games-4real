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

export interface Configuration {
  /** Les deux joueurs : celui qui a les blancs, puis celui qui a les noirs. */
  readonly prenoms: readonly string[];
  /** « Avec la pendule » : chacun a son temps. Sinon, la partie se joue sans limite de temps. */
  readonly avecPendule: boolean;
  /** Le temps de chacun, en minutes, dans le même ordre que `prenoms`, s'il y a la pendule. */
  readonly minutes: readonly Minutes[];
  readonly ajout: Ajout;
  /**
   * « Touché en silence » : le téléphone ne dit plus « Touché », une paire touchée reste secrète.
   * Absent des parties et réglages enregistrés avant l'option : désactivée.
   */
  readonly toucheEnSilence?: boolean;
}

export type CodeErreur =
  | CodeErreurPendule
  | 'HORS_DE_SON_TOUR'
  | 'DEUX_PRISES_AU_PLUS'
  | 'PRISE_DEJA_DECLAREE'
  | 'UNE_ACTION_PAR_TOUR'
  | 'PLUS_D_ACCUSATION'
  | 'PAIRE_DEJA_CONNUE'
  | 'PAIRE_PAS_INTACTE'
  | 'SILENCE_INVALIDE';
