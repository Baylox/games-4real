import type { Configuration, Paire } from '../domaine/types';

/** La table parle : chaque consigne à son tour, puis le débat. `numero` : à partir de 0. */
export type EtapeDeDiscussion =
  | { readonly phase: 'question'; readonly numero: number }
  | { readonly phase: 'debat' };

export type Etape =
  /** Le téléphone fait le tour : chacun lit sa carte, `vu` dès qu'il l'a affichée. */
  | { readonly phase: 'cartes'; readonly joueur: number; readonly vu: boolean }
  | EtapeDeDiscussion
  /**
   * Un joueur relit sa carte pendant la discussion : `joueur` est `null` tant que personne n'a
   * touché son prénom. `retour` : là où la table en était.
   */
  | {
      readonly phase: 'relecture';
      readonly retour: EtapeDeDiscussion;
      readonly joueur: number | null;
    }
  /** Le téléphone refait le tour : `joueur` touche deux prénoms en secret. */
  | { readonly phase: 'vote'; readonly joueur: number }
  /** Tout le monde a voté ; la table se rassemble avant la révélation. */
  | { readonly phase: 'depouillement' }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

/** Une partie. Les joueurs sont désignés par leur position dans `configuration.prenoms`. */
export interface SessionComplices {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  readonly complices: Paire;
  /** L'alibi de chaque joueur ; les deux complices ont le même. */
  readonly alibis: readonly string[];
  /** Les consignes, dans l'ordre (« Un bruit »). Une ancienne partie garde ses deux questions. */
  readonly questions: readonly string[];
  /** Qui répond en premier à chaque consigne. */
  readonly premiers: readonly number[];
  /** Les deux prénoms touchés par chaque joueur, `null` s'il n'a pas voté. */
  readonly votes: readonly (Paire | null)[];
  readonly etape: Etape;
}

/** Des alibis et des consignes : toute la liste, ou ce que l'appareil en a déjà montré. */
export interface Listes {
  readonly alibis: readonly string[];
  readonly questions: readonly string[];
}
