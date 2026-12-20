export type Alea = () => number;

/** Heure courante en millisecondes. */
export type Horloge = () => number;

export type NombreDeManches = 3 | 5 | 10;

/** Normale : de 20 à 60 secondes. Courte : de 10 à 30 secondes. */
export type Meche = 'normale' | 'courte';

/** Le sens du passage du téléphone : celui de la tablée, ou l'inverse après un demi-tour. */
export type Sens = 'tablee' | 'inverse';

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone passe de l'un au suivant. */
  readonly prenoms: readonly string[];
  readonly manches: NombreDeManches;
  /** Absent des sessions enregistrées avant le choix de la mèche : la mèche normale. */
  readonly meche?: Meche;
  /** Les familles de thèmes cochées. Absent des sessions enregistrées avant les familles : toutes. */
  readonly familles?: readonly string[];
  /**
   * Avec cette option, la dernière manche rapporte 2 points à chaque épargné au lieu de 1.
   * Absent des sessions enregistrées avant l'option : désactivée.
   */
  readonly derniereMancheExplosive?: boolean;
  /**
   * Avec cette option, chaque « Passé ! » peut inverser le sens du passage.
   * Absent des sessions enregistrées avant l'option : désactivée.
   */
  readonly demiTour?: boolean;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_DE_MANCHES_INVALIDE'
  | 'AUCUN_THEME'
  | 'AUCUNE_FAMILLE'
  | 'MECHE_INVALIDE'
  | 'DERNIERE_MANCHE_INVALIDE'
  | 'DEMI_TOUR_INVALIDE';
