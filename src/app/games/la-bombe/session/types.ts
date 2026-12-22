import type { Configuration, Sens } from '../domaine/types';

export type Etape =
  /** « Passe le téléphone à … » : le thème reste caché tant que le téléphone change de mains. */
  | { readonly phase: 'passage' }
  /**
   * Celui qui commence lit le thème à toute la table, sans limite de temps : la mèche ne part qu'au
   * toucher de « Allumer la mèche ».
   */
  | { readonly phase: 'theme' }
  /**
   * `heureExplosion` : heure secrète de l'explosion, en millisecondes. Jamais affichée.
   * `tempsRestant` : présent quand l'écran a été quitté pendant la mèche, qui est alors en pause ;
   * au retour, l'explosion est replacée ce temps-là plus tard. Jamais affiché non plus.
   */
  | { readonly phase: 'meche'; readonly heureExplosion: number; readonly tempsRestant?: number }
  /** Elle était dans les mains du joueur en cours. */
  | { readonly phase: 'explosion' }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionBombe {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** Numéro de la manche en cours, à partir de 1. */
  readonly manche: number;
  /** Position, dans `configuration.prenoms`, du joueur qui tient le téléphone. */
  readonly joueur: number;
  /** Thème de la manche en cours, montré à toute la table avant d'allumer la mèche. */
  readonly theme: string;
  /** Historique des thèmes joués sur l'appareil, celui de la manche en cours compris. */
  readonly themesJoues: readonly string[];
  /** Le perdant de chaque manche terminée, dans l'ordre des manches. */
  readonly explosions: readonly number[];
  /**
   * Sens du passage dans la manche en cours. Absent des sessions enregistrées avant
   * « Demi-tour » : le sens de la tablée.
   */
  readonly sens?: Sens;
  /**
   * Vrai quand le dernier « Passé ! » a inversé le sens : l'écran du joueur en cours l'annonce.
   * Absent des sessions enregistrées avant « Demi-tour » : pas de demi-tour.
   */
  readonly demiTour?: boolean;
  /**
   * Présent quand la partie s'est finie sur plusieurs ex æquo en tête : les perdants des manches
   * de départage, dans l'ordre. Les ex æquo encore en lice sont ceux qui n'y figurent pas.
   * Absent hors départage, et des sessions enregistrées avant lui.
   */
  readonly departage?: readonly number[];
  /** Heure du dernier geste pris en compte, en millisecondes : sert à ignorer un double toucher. */
  readonly dernierGeste: number;
  readonly etape: Etape;
}
