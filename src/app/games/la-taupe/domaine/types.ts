/** Le temps de chaque camp, en minutes. */
export type Minutes = 5 | 10 | 15;

/** 0 pour les blancs, 1 pour les noirs. */
export type Camp = 0 | 1;

export type Alea = () => number;

export interface Configuration {
  /**
   * Toute la table. Les quatre premiers sont à l'échiquier, dans l'ordre où ils jouent : un blanc,
   * un noir, le second blanc, le second noir. Les suivants sont jurés.
   */
  readonly prenoms: readonly string[];
  readonly minutes: Minutes;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'MEME_JOUEUR'
  | 'TEMPS_INVALIDE';
