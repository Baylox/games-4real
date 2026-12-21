import type { DureeMinuteur } from './minuteur';

export type Paire = readonly [string, string];

export interface Categorie {
  readonly id: string;
  readonly nom: string;
  readonly paires: readonly Paire[];
}

export interface DonneesPaires {
  readonly categories: readonly Categorie[];
}

/** Format : `${idCategorie}:${premierMot}/${secondMot}`, mots dans l'ordre du fichier (ex. "noel:Sapin/Guirlande"). */
export type IdentifiantPaire = string;

export interface Configuration {
  readonly prenoms: readonly string[];
  readonly nombreIntrus: number;
  readonly joueurSansMot: boolean;
  /** Absent dans les sessions enregistrées avant l'arrivée du provocateur : vaut alors `false`. */
  readonly dindon?: boolean;
  /** Deux civils liés, qui sortent ensemble. Absent des sessions enregistrées avant leur arrivée : vaut `false`. */
  readonly inseparables?: boolean;
  /** Variante : chaque intrus lit qu'il est l'intrus sous son mot. Absent des anciennes sessions : vaut `false`. */
  readonly intrusLeSait?: boolean;
  /** Variante : une contrainte tirée à chaque tour d'indices. Absent des anciennes sessions : vaut `false`. */
  readonly contrainteDuTour?: boolean;
  /** Variante : minutes de discussion avant chaque vote. Absent : pas de minuteur, comme dans les anciennes sessions. */
  readonly minuteurDiscussion?: DureeMinuteur;
  /**
   * Un civil, l'enquêteur, demande une fois au téléphone si un joueur a le mot des civils. Se joue
   * avec le vote secret. Absent des anciennes sessions : vaut `false`.
   */
  readonly enqueteur?: boolean;
  /** Variante : 10 secondes par indice, compte à rebours à l'écran. Absent des anciennes sessions : vaut `false`. */
  readonly indicesChronometres?: boolean;
  /** Variante : chacun vote en secret sur le téléphone, à son tour. Absent des anciennes sessions : vaut `false`. */
  readonly voteSecret?: boolean;
  readonly categories: readonly string[];
}

export interface PaireTiree {
  readonly identifiant: IdentifiantPaire;
  readonly idCategorie: string;
  readonly motCivil: string;
  readonly motIntrus: string;
}

/**
 * `dindon` est le rôle que les joueurs lisent « provocateur ». La valeur garde son ancien nom, comme le
 * champ `dindon` de la configuration et des réglages : elle est enregistrée sur l'appareil, et les
 * parties, l'historique et les réglages d'avant doivent se relire.
 */
export type Role = 'civil' | 'intrus' | 'sans-mot' | 'dindon';

/** `id` = position du joueur dans `Configuration.prenoms` (0, 1, 2…). */
export interface Joueur {
  readonly id: number;
  readonly prenom: string;
  readonly role: Role;
  readonly mot: string | null;
  readonly elimine: boolean;
  /** `id` de son inséparable : si l'un des deux est éliminé, l'autre sort avec lui. Absent pour les autres joueurs. */
  readonly inseparable?: number;
  /** Vrai pour l'enquêteur, un civil ordinaire. Absent pour les autres joueurs. */
  readonly enqueteur?: true;
}

/** Une élimination par vote : `joueur` est celui que la table a désigné. */
export interface Elimination {
  readonly joueur: number;
  readonly role: Role;
  /** `id` de l'inséparable sorti avec lui. Absent quand le joueur éliminé n'en avait pas. */
  readonly emporte?: number;
}

export type StatutPartie = 'en-cours' | 'attente-devinette' | 'terminee';

export type Vainqueur = 'civils' | 'intrus' | 'sans-mot';

export interface Partie {
  readonly joueurs: readonly Joueur[];
  readonly paire: PaireTiree;
  readonly statut: StatutPartie;
  readonly vainqueur: Vainqueur | null;
  readonly eliminations: readonly Elimination[];
}

export interface PointsJoueur {
  readonly joueur: number;
  readonly points: number;
}

export type Alea = () => number;

/** Heure courante en millisecondes depuis l'époque, injectée comme le hasard. */
export type Horloge = () => number;

export type CodeErreur =
  | 'NOMBRE_JOUEURS_INVALIDE'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'NOMBRE_INTRUS_INVALIDE'
  | 'SANS_MOT_INTERDIT'
  | 'DINDON_INTERDIT'
  | 'INSEPARABLES_INTERDITS'
  | 'ENQUETEUR_INTERDIT'
  | 'ENQUETEUR_SANS_VOTE_SECRET'
  | 'CIVILS_INSUFFISANTS'
  | 'AUCUNE_CATEGORIE'
  | 'CATEGORIE_INCONNUE'
  | 'CATEGORIE_VIDE'
  | 'JOUEUR_INCONNU'
  | 'JOUEUR_DEJA_ELIMINE'
  | 'PARTIE_TERMINEE'
  | 'DEVINETTE_EN_ATTENTE'
  | 'AUCUNE_DEVINETTE_EN_ATTENTE'
  | 'PARTIE_NON_TERMINEE';
