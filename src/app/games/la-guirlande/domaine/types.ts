/** Tours de table : chacun ouvre autant de manches, une par tour. */
export type NombreDeTours = 1 | 2;

/** Nombre de manches fixe, quel que soit le nombre de joueurs, d'avant les tours de table. */
export type AncienNombreDeManches = 3 | 5;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone passe de l'un au suivant. */
  readonly prenoms: readonly string[];
  /** Autant de manches que de joueurs par tour de table. Absent dans une ancienne partie. */
  readonly tours?: NombreDeTours;
  /**
   * Seulement dans une partie enregistrée avant les tours de table : 3 ou 5 manches. Gardé pour
   * qu'elle se termine comme elle a commencé ; jamais avec `tours`.
   */
  readonly manches?: AncienNombreDeManches;
  /**
   * « Deux ampoules à la fois » : chacun accroche deux ampoules au lieu d'une. Absent dans une
   * partie enregistrée avant l'option : une seule ampoule. Le champ garde le nom qu'il avait quand
   * les ampoules étaient des papillotes, pour que les parties enregistrées se reprennent telles
   * quelles.
   */
  readonly deuxPapillotes?: boolean;
  /**
   * « À rebours » : chacun rejoue la guirlande de la dernière ampoule à la première. Absent dans
   * une partie enregistrée avant l'option : dans l'ordre.
   */
  readonly aRebours?: boolean;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_DE_TOURS_INVALIDE';
