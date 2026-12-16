import type { Configuration, MancheJouee, Theme } from '../domaine/types';

export type Etape =
  /** Le téléphone fait le tour de la table : `joueur` lit son numéro, `vu` dès qu'il l'a affiché. */
  | { readonly phase: 'lecture'; readonly joueur: number; readonly vu: boolean }
  /** Chacun donne sa réponse à voix haute, sans dire de chiffre. */
  | { readonly phase: 'reponses' }
  /** Le capitaine range les joueurs, du plus petit numéro supposé au plus grand. */
  | { readonly phase: 'rangement'; readonly ordre: readonly number[] }
  /** Les numéros sont dévoilés : la manche est la dernière de `manchesJouees`. */
  | { readonly phase: 'revelation' }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionDe1A10 {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** Numéro de la manche en cours, à partir de 1. Le capitaine s'en déduit. */
  readonly manche: number;
  /** Thème de la manche en cours. */
  readonly theme: Theme;
  /** Sujets des thèmes joués sur l'appareil, celui de la manche en cours compris. */
  readonly themesJoues: readonly string[];
  /** Numéro secret de chaque joueur pour la manche en cours, dans l'ordre de la tablée. */
  readonly numeros: readonly number[];
  /** Les manches rangées par leur capitaine, dans l'ordre des manches. */
  readonly manchesJouees: readonly MancheJouee[];
  readonly etape: Etape;
}
