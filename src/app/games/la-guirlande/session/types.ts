import type { Couleur } from '../domaine/couleurs';
import type { BilanDeManche } from '../domaine/points';
import type { Configuration } from '../domaine/types';

export type Etape =
  /** « Passe le téléphone à … » : rien ne se touche avant « C’est moi ». */
  | { readonly phase: 'passage' }
  /** Le joueur en cours rejoue la guirlande, puis ajoute une papillote au bout (ou deux). */
  | { readonly phase: 'jeu' }
  /** Le joueur en cours vient de toucher `touchee` au lieu de `attendue` : il est éliminé. */
  | { readonly phase: 'erreur'; readonly touchee: Couleur; readonly attendue: Couleur }
  /** Il ne reste qu'un joueur en lice : la manche est finie. */
  | { readonly phase: 'bilan' }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionGuirlande {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** Numéro de la manche en cours, à partir de 1. */
  readonly manche: number;
  /** La guirlande de la manche, de la première papillote à la dernière accrochée. */
  readonly guirlande: readonly Couleur[];
  /** Pour chaque joueur de la tablée : encore en lice dans la manche, ou éliminé. */
  readonly enLice: readonly boolean[];
  /** Position, dans `configuration.prenoms`, du joueur qui tient le téléphone. */
  readonly joueur: number;
  /** Papillotes déjà rejouées justes par le joueur en cours, pendant son tour. */
  readonly rejouees: number;
  /**
   * Papillotes déjà accrochées par le joueur en cours, pendant son tour : avec « Deux papillotes à
   * la fois », le téléphone ne passe qu'après la deuxième. Absent dans une partie enregistrée avant
   * l'option : aucune.
   */
  readonly ajoutees?: number;
  /** Papillotes rejouées justes par chaque joueur dans la manche en cours. */
  readonly justes: readonly number[];
  /** Les manches terminées, la manche en cours comprise sur l'écran du bilan. */
  readonly manchesJouees: readonly BilanDeManche[];
  readonly etape: Etape;
}
