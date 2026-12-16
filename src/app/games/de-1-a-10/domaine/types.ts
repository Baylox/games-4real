export type Alea = () => number;

export type NombreDeManches = 3 | 5;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le capitaine change dans cet ordre. */
  readonly prenoms: readonly string[];
  readonly manches: NombreDeManches;
}

/** « Un cadeau de Noël, du pire (1) au plus beau (10) ». */
export interface Theme {
  readonly sujet: string;
  /** Ce que vaut le numéro 1, avec son article : « le pire ». */
  readonly petit: string;
  /** Ce que vaut le numéro 10, avec son article : « le plus beau ». */
  readonly grand: string;
}

/** Une manche rangée par le capitaine. Les joueurs sont désignés par leur position dans la tablée. */
export interface MancheJouee {
  /** Les joueurs tels que le capitaine les a rangés, du plus petit numéro supposé au plus grand. */
  readonly ordre: readonly number[];
  /** Le numéro secret de chaque joueur. */
  readonly numeros: readonly number[];
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_DE_MANCHES_INVALIDE'
  | 'AUCUN_THEME'
  | 'PLACE_INVALIDE';
