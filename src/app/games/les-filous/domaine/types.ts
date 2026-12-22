export type Alea = () => number;

/** Nombre de manches à réussir pour gagner. */
export type Objectif = 2 | 3;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : on joue et on se passe le téléphone ainsi. */
  readonly prenoms: readonly string[];
  readonly objectif: Objectif;
}

export type Contrat =
  | 'discret'
  | 'paire'
  | 'gourmand'
  | 'dernier'
  | 'double'
  | 'suiveur'
  | 'genereux'
  | 'jumeau';

/** Les deux contrats entre lesquels un joueur choisit. */
export type Offre = readonly [Contrat, Contrat];

/** « Je dis que `cible` a ce contrat. » Les joueurs sont désignés par leur position. */
export interface Accusation {
  readonly cible: number;
  readonly contrat: Contrat;
}

/** Une manche où tout est joué : un contrat et une accusation par joueur, un gagnant par pli. */
export interface MancheJouee {
  readonly premier: number;
  readonly contrats: readonly Contrat[];
  /** Le joueur qui a ramassé chaque pli, dans l'ordre. */
  readonly plis: readonly number[];
  readonly accusations: readonly Accusation[];
}

export type Verdict = 'reussi' | 'rate' | 'decouvert';

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'OBJECTIF_INVALIDE'
  | 'CHOIX_INVALIDE';
