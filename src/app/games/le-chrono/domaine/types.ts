export type NombreDeManches = 3 | 5;

/**
 * L'ancien choix des cibles, retiré : `habituelles` (10, 15, 20 s) ou `petits` (6, 8, 10 s). Il
 * ne reste que dans les parties enregistrées avant son retrait, pour qu'elles se terminent avec
 * leurs cibles.
 */
export type AncienneSerieDeCibles = 'habituelles' | 'petits';

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone passe de l'un au suivant. */
  readonly prenoms: readonly string[];
  readonly manches: NombreDeManches;
  /**
   * Qui touche « Stop » après la cible ne marque rien dans la manche. Absente des parties
   * enregistrées avant ce choix : elles se jouent sans.
   */
  readonly sansDepasser?: boolean;
  /**
   * Le chrono reste caché dès « Partir » : chacun compte seul depuis zéro. Absente des parties
   * enregistrées avant ce choix : le chrono s'y affiche ses 3 premières secondes.
   */
  readonly sansRepere?: boolean;
}

/** La configuration d'une partie enregistrée, qui peut encore porter l'ancien choix des cibles. */
export interface ConfigurationEnregistree extends Configuration {
  /** Absente des nouvelles parties et des plus anciennes : elles suivent 10, 15, 20 secondes. */
  readonly cibles?: AncienneSerieDeCibles;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_DE_MANCHES_INVALIDE';
