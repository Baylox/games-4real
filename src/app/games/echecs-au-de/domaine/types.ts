import type {
  Ajout,
  CodeErreur as CodeErreurPendule,
  Minutes,
} from '../../la-pendule/domaine/types';

export type { Ajout, Minutes };

/** 0 pour le joueur qui a les blancs, 1 pour celui qui a les noirs. */
export type Joueur = 0 | 1;

/** Les six faces du dé. */
export type Piece = 'pion' | 'cavalier' | 'fou' | 'tour' | 'dame' | 'roi';

export interface Configuration {
  /** Les deux joueurs : celui qui a les blancs, puis celui qui a les noirs. */
  readonly prenoms: readonly string[];
  /**
   * « Avec la pendule » : chacun a son temps, comme à La pendule d’échecs. Absent des parties et
   * réglages enregistrés avant l'option : la partie se joue sans limite de temps.
   */
  readonly avecPendule?: boolean;
  /**
   * Le temps de chacun, en minutes, dans le même ordre que `prenoms`. Obligatoire avec la pendule ;
   * sans elle, gardé prêt pour la partie suivante, ou absent.
   */
  readonly minutes?: readonly Minutes[];
  /** Les secondes ajoutées après chaque coup. Obligatoire avec la pendule, comme `minutes`. */
  readonly ajout?: Ajout;
}

export type CodeErreur = CodeErreurPendule;
