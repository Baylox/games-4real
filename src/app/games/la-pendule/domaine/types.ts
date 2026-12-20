export type Minutes = 1 | 3 | 5 | 10 | 15 | 30;

/** Secondes ajoutées au temps d'un joueur après chacun de ses coups. */
export type Ajout = 0 | 2 | 5;

/** 0 pour le joueur qui a les blancs, 1 pour celui qui a les noirs. */
export type Joueur = 0 | 1;

export interface Configuration {
  /** Les deux joueurs : celui qui a les blancs, puis celui qui a les noirs. */
  readonly prenoms: readonly string[];
  /** Le temps de chacun, en minutes, dans le même ordre que `prenoms`. */
  readonly minutes: readonly Minutes[];
  readonly ajout: Ajout;
  /**
   * Option « Armageddon » : une nulle fait gagner les noirs. Absente des sessions et des réglages
   * enregistrés avant l'option : la partie se joue alors sans elle.
   */
  readonly armageddon?: boolean;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'DEUX_JOUEURS_ATTENDUS'
  | 'PRENOM_VIDE'
  | 'MEME_JOUEUR'
  | 'TEMPS_INVALIDE'
  | 'AJOUT_INVALIDE';
