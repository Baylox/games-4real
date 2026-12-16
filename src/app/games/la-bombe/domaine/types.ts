export type Alea = () => number;

/** Heure courante en millisecondes. */
export type Horloge = () => number;

export type NombreDeManches = 3 | 5 | 10;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone passe de l'un au suivant. */
  readonly prenoms: readonly string[];
  readonly manches: NombreDeManches;
  /** Les familles de thèmes cochées. Absent des sessions enregistrées avant les familles : toutes. */
  readonly familles?: readonly string[];
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_DE_MANCHES_INVALIDE'
  | 'AUCUN_THEME'
  | 'AUCUNE_FAMILLE';
