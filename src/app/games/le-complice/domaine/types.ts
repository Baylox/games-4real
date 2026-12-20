export type Alea = () => number;

export type NombreDeManches = 3 | 5;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone fait le tour dans cet ordre. */
  readonly prenoms: readonly string[];
  readonly manches: NombreDeManches;
  /** Les familles de questions cochées. Absent des sessions enregistrées avant les familles : toutes. */
  readonly familles?: readonly string[];
  /**
   * Avec cette option, le complice démasqué ne marque rien de la manche.
   * Absent des sessions enregistrées avant l'option : désactivée.
   */
  readonly compliceDemasqueRuine?: boolean;
}

/** Une question du fichier de données : trois choix, dont la bonne réponse. */
export interface Question {
  readonly question: string;
  readonly choix: readonly string[];
  readonly reponse: string;
}

/** Une question telle qu'elle est posée dans une manche : ses choix mélangés. */
export interface QuestionPosee {
  readonly question: string;
  readonly choix: readonly string[];
  /** Place de la bonne réponse dans `choix`. */
  readonly bonne: number;
}

/** Une manche finie. Les joueurs sont désignés par leur position dans la tablée. */
export interface MancheJouee {
  readonly complice: number;
  /** Nombre de bonnes réponses de chaque joueur. */
  readonly bonnesReponses: readonly number[];
  /** Le suspect désigné par chaque joueur. */
  readonly votes: readonly number[];
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_DE_MANCHES_INVALIDE'
  | 'PAS_ASSEZ_DE_QUESTIONS'
  | 'CHOIX_INVALIDE'
  | 'SUSPECT_INVALIDE'
  | 'AUCUNE_FAMILLE'
  | 'COMPLICE_RUINE_INVALIDE';
