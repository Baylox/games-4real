export type Alea = () => number;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone fait le tour dans cet ordre. */
  readonly prenoms: readonly string[];
}

/**
 * Un écart à la cible, en demi-secondes : 0 pour 0 s, 1 pour 0,5 s… et 6 pour 3 s ou plus.
 * L'arrondi fait partie du jeu : plusieurs joueurs partagent le même écart, et un mensonge ne
 * désigne pas aussitôt son auteur.
 */
export type Ecart = number;

/** Une manche terminée, dans l'ordre de la tablée. */
export interface MancheJouee {
  readonly ecarts: readonly Ecart[];
  /** L'écart que chacun dit être le sien ; `null` pour une manche propre, qui n'a pas d'annonces. */
  readonly annonces: readonly Ecart[] | null;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'PAS_ASSEZ_DE_QUESTIONS'
  | 'ANNONCE_INVALIDE'
  | 'SUSPECT_INVALIDE';
