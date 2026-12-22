export type Alea = () => number;

/** Durée d'un débat, en minutes. */
export type DureeDeDiscussion = 3 | 4 | 5;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone fait le tour dans cet ordre. */
  readonly prenoms: readonly string[];
  readonly discussion: DureeDeDiscussion;
}

export type Camp = 'honnete' | 'faussaire';

/** Un télégramme lu en secret. Les joueurs sont désignés par leur position dans la tablée. */
export interface Telegramme {
  readonly lecteur: number;
  readonly sujet: number;
  /** Le camp que le télégramme attribue au sujet : le bon, sauf s'il est truqué. */
  readonly dit: Camp;
  readonly truque: boolean;
  /** Les faussaires qui l'ont truqué ; vide pour un vrai, et la première nuit (truqué d'avance). */
  readonly par: readonly number[];
}

export interface Nuit {
  /** Dans l'ordre de la tablée ; un faussaire démasqué n'en reçoit pas. */
  readonly telegrammes: readonly Telegramme[];
  /**
   * Le prénom touché par chaque joueur sous « À qui fais-tu le plus confiance ? », `null` s'il n'a
   * pas encore répondu ou n'a pas à le faire. C'est ainsi qu'un faussaire truque la nuit suivante.
   */
  readonly confiances: readonly (number | null)[];
}

export interface Jour {
  /**
   * Le suspect de chaque joueur, `null` pour un faussaire démasqué, qui ne vote plus. Tous `null` à
   * une petite table, où l'on vote au doigt.
   */
  readonly votes: readonly (number | null)[];
  /** Le joueur désigné par la table, dont le camp est révélé. */
  readonly designe: number;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'DISCUSSION_INVALIDE'
  | 'CHOIX_INVALIDE';
