export type NombreDeManches = 3 | 5;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone passe de l'un au suivant. */
  readonly prenoms: readonly string[];
  readonly manches: NombreDeManches;
  /**
   * « Deux papillotes à la fois » : chacun accroche deux papillotes au lieu d'une. Absent dans une
   * partie enregistrée avant l'option : une seule papillote.
   */
  readonly deuxPapillotes?: boolean;
  /**
   * « À rebours » : chacun rejoue la guirlande de la dernière papillote à la première. Absent dans
   * une partie enregistrée avant l'option : dans l'ordre.
   */
  readonly aRebours?: boolean;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_DE_MANCHES_INVALIDE';
