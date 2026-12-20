import type { Configuration, MancheJouee, QuestionPosee } from '../domaine/types';

export type Etape =
  /** Le téléphone fait le tour : `joueur` lit son rôle en secret, `vu` dès qu'il l'a affiché. */
  | { readonly phase: 'roles'; readonly joueur: number; readonly vu: boolean }
  /**
   * Le téléphone refait le tour : `joueur` répond seul. `question` : le rang de la question
   * affichée, `null` tant que le téléphone passe de main en main.
   */
  | { readonly phase: 'quiz'; readonly joueur: number; readonly question: number | null }
  /** Le téléphone affiche les scores de la manche à toute la table, qui discute. */
  | { readonly phase: 'scores' }
  /** Le téléphone refait le tour : `joueur` désigne son suspect en secret. */
  | { readonly phase: 'vote'; readonly joueur: number }
  /** Le complice est dévoilé : la manche est la dernière de `manchesJouees`. */
  | { readonly phase: 'revelation' }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionComplice {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** Numéro de la manche en cours, à partir de 1. */
  readonly manche: number;
  /** Position, dans `configuration.prenoms`, du complice de la manche en cours. */
  readonly complice: number;
  /**
   * Les questions de la manche, les mêmes pour toute la table : 5, ou 3 à partir de 7 joueurs.
   * Leur nombre reste celui du début de la partie.
   */
  readonly questions: readonly QuestionPosee[];
  /** Énoncés des questions posées sur l'appareil, celles de la manche en cours comprises. */
  readonly questionsPosees: readonly string[];
  /** Pour chaque joueur, le choix fait à chaque question déjà répondue de la manche. */
  readonly reponses: readonly (readonly number[])[];
  /** Le suspect désigné par chaque joueur qui a déjà voté, dans l'ordre de la tablée. */
  readonly votes: readonly number[];
  /** Les manches dévoilées, dans l'ordre des manches. */
  readonly manchesJouees: readonly MancheJouee[];
  readonly etape: Etape;
}
