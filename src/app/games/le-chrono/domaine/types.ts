export type NombreDeManches = 3 | 5;

/** Les cibles de la partie : `habituelles` (10, 15, 20 s) ou `petits` (6, 8, 10 s). */
export type SerieDeCibles = 'habituelles' | 'petits';

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone passe de l'un au suivant. */
  readonly prenoms: readonly string[];
  readonly manches: NombreDeManches;
  /** Absente des parties enregistrées avant ce choix : elles suivent les cibles habituelles. */
  readonly cibles?: SerieDeCibles;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_DE_MANCHES_INVALIDE'
  | 'SERIE_DE_CIBLES_INVALIDE';
