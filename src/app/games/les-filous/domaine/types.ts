export type Alea = () => number;

/** Nombre de points à atteindre, seul en tête, pour gagner. */
export type Objectif = 7 | 10;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : on joue et on se passe le téléphone ainsi. */
  readonly prenoms: readonly string[];
  readonly objectif: Objectif;
}

export type Contrat = 'discret' | 'paire' | 'gourmand' | 'dernier' | 'suiveur' | 'jumeau';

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
  /** Le contrat annoncé par chacun à voix haute. Absent d'une manche d'avant les annonces notées. */
  readonly annonces?: readonly Contrat[];
  /** Le joueur qui a ramassé chaque pli, dans l'ordre. */
  readonly plis: readonly number[];
  readonly accusations: readonly Accusation[];
}

export type Verdict = 'reussi' | 'rate' | 'decouvert';

/** Les points d'un joueur à une manche. Ils ne sortent jamais de la partie. */
export interface Gain {
  /** Son contrat est rempli, même deviné. */
  readonly rempli: 0 | 1;
  /** Et personne ne l'a deviné. */
  readonly secret: 0 | 1;
  /** Et il l'avait annoncé pour de bon, même deviné. */
  readonly annonce: 0 | 1;
  /** Au moins un joueur l'a accusé à tort. */
  readonly leurre: 0 | 1;
  /** Il a deviné le contrat de celui qu'il accuse. */
  readonly accusation: 0 | 1;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'OBJECTIF_INVALIDE'
  | 'CHOIX_INVALIDE';
