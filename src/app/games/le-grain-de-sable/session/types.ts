import type { Configuration, Ecart, MancheJouee } from '../domaine/types';

export type Etape =
  /** Le téléphone fait le tour : le joueur lit son rôle en secret, `vu` dès qu'il l'a affiché. */
  | { readonly phase: 'roles'; readonly vu: boolean }
  /** « Passe le téléphone à … » : la question à lire à la table, rien ne part avant « C’est moi ». */
  | { readonly phase: 'passage' }
  /**
   * Le joueur voit la cible et touche « Partir » quand il est prêt. `interrompu` : son essai
   * précédent a été coupé avant « Stop » (page rechargée, écran quitté), il le recommence.
   */
  | { readonly phase: 'essai'; readonly interrompu: boolean }
  /**
   * L'essai court depuis `depart`, heure de l'horloge en millisecondes, jusqu'à la même durée pour
   * tous. `ecart` : ce que « Stop » a donné, `null` tant qu'il n'a pas été touché.
   */
  | { readonly phase: 'chrono'; readonly depart: number; readonly ecart: Ecart | null }
  /** Le joueur lit son écart en secret, `vu` dès qu'il l'a affiché. */
  | { readonly phase: 'ecart'; readonly vu: boolean }
  /** Téléphone au milieu de la table : `joueur` dit quel écart de la liste est le sien. */
  | { readonly phase: 'annonces' }
  /** La manche est la dernière de `manchesJouees` : la liste, et qui réclame quoi. */
  | { readonly phase: 'bilan' }
  /** Les trois manches sont jouées : la table compare tout ce qui a été dit. */
  | { readonly phase: 'debat' }
  /** Le téléphone fait le tour : `joueur` désigne son suspect en secret. */
  | { readonly phase: 'vote' }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionGrain {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** Position du saboteur dans `configuration.prenoms`, le même toute la partie. */
  readonly saboteur: number;
  /** Une question par essai, dans l'ordre où elles sont lues à la table. */
  readonly questions: readonly string[];
  /** Numéro de la manche en cours, à partir de 1 : la cible en dépend. */
  readonly manche: number;
  /** Position de celui qui tient le téléphone, ou dont c'est le tour d'annoncer. */
  readonly joueur: number;
  /** L'écart de chacun dans la manche en cours ; `null` pour qui n'a pas encore joué. */
  readonly ecarts: readonly (Ecart | null)[];
  /** Ce que chacun a annoncé dans la manche en cours ; `null` pour qui n'a encore rien dit. */
  readonly annonces: readonly (Ecart | null)[];
  readonly manchesJouees: readonly MancheJouee[];
  /** Le suspect désigné par chaque joueur qui a déjà voté, dans l'ordre de la tablée. */
  readonly votes: readonly number[];
  readonly etape: Etape;
}
