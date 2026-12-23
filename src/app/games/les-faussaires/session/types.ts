import type { Configuration, Jour, Nuit } from '../domaine/types';

export type Etape =
  /**
   * Le téléphone fait le tour. `lecture` : le joueur lit son télégramme, `vu` dès qu'il l'a affiché.
   * `confiance` : il touche le prénom de celui à qui il se fie, sauf la dernière nuit.
   * `confirmation` : il lit en secret ce que change son choix, `vu` dès qu'il l'a affiché.
   */
  | {
      readonly phase: 'nuit';
      readonly joueur: number;
      readonly temps: 'lecture' | 'confiance' | 'confirmation';
      readonly vu: boolean;
      /** À la confirmation, le complice qu'un faussaire a touché : un honnête est truqué à sa place. */
      readonly complice?: number;
    }
  /** Toute la table débat. `fin` : l'heure où le minuteur tombe à zéro ; il ne bloque rien. */
  | { readonly phase: 'debat'; readonly fin: number }
  /** Le téléphone refait le tour : `joueur` désigne son suspect en secret. */
  | { readonly phase: 'vote'; readonly joueur: number }
  /** À une petite table, chacun montre un joueur du doigt ; la table touche le plus montré. */
  | { readonly phase: 'designation' }
  /** Les voix sont comptées ; toute la table regarde avant de révéler le camp de `designe`. */
  | { readonly phase: 'depouillement'; readonly designe: number }
  /** Plusieurs joueurs ont le plus de voix : la table les départage à main levée. */
  | { readonly phase: 'egalite'; readonly exAequo: readonly number[] }
  /** Le camp du joueur désigné est révélé : c'est le dernier de `jours`. */
  | { readonly phase: 'revelation' }
  | { readonly phase: 'fin' };

/** Où mène un débat : à une accusation, ou droit à la nuit suivante. */
export type SuiteDuDebat = 'vote' | 'nuit';

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

/** Une partie. Les joueurs sont désignés par leur position dans `configuration.prenoms`. */
export interface SessionFaussaires {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  readonly faussaires: readonly number[];
  /** Qui parle en premier le premier jour ; ensuite, son voisin, et ainsi de suite. */
  readonly premierAParler: number;
  /** Les nuits, celle en cours comprise. */
  readonly nuits: readonly Nuit[];
  /** Les votes du jour en cours, par joueur : `null` s'il n'a pas voté. */
  readonly votes: readonly (number | null)[];
  /** Les jours terminés, joueur désigné compris. */
  readonly jours: readonly Jour[];
  readonly etape: Etape;
}
