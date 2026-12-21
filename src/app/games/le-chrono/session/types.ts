import type { ConfigurationEnregistree } from '../domaine/types';

export type Etape =
  /** « Passe le téléphone à … » : rien ne se touche avant « C’est moi ». */
  | { readonly phase: 'passage' }
  /**
   * Le joueur en cours voit la cible et touche « Partir » quand il est prêt. `interrompu` : son
   * essai précédent a été coupé (page rechargée, écran quitté), il le recommence.
   */
  | { readonly phase: 'essai'; readonly interrompu: boolean }
  /** Le chrono tourne depuis `depart`, heure de l'horloge en millisecondes. Jamais affichée. */
  | { readonly phase: 'chrono'; readonly depart: number }
  /** Tout le monde a joué : les temps, les écarts et les points de la manche. */
  | { readonly phase: 'revelation' }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionChrono {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: ConfigurationEnregistree;
  /** Numéro de la manche en cours, à partir de 1 : la cible en dépend. */
  readonly manche: number;
  /** Position, dans `configuration.prenoms`, du joueur qui tient le téléphone. */
  readonly joueur: number;
  /** Le temps de chacun dans la manche en cours, en centièmes ; `null` pour qui n'a pas joué. */
  readonly temps: readonly (number | null)[];
  /** Les temps de chaque manche terminée, en centièmes, dans l'ordre de la tablée. */
  readonly manchesJouees: readonly (readonly number[])[];
  readonly etape: Etape;
}
