import type { Configuration } from '../domaine/types';

export type Etape =
  /** « Passe le téléphone à … » : la mèche ne part qu'au toucher de « Allumer la mèche ». */
  | { readonly phase: 'passage' }
  /** `heureExplosion` : heure secrète de l'explosion, en millisecondes. Jamais affichée. */
  | { readonly phase: 'meche'; readonly heureExplosion: number }
  /** La bombe a explosé dans les mains du joueur en cours. */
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
  /** Thème de la manche en cours, montré une fois la mèche allumée. */
  readonly theme: string;
  /** Historique des thèmes joués sur l'appareil, celui de la manche en cours compris. */
  readonly themesJoues: readonly string[];
  /** Le perdant de chaque manche terminée, dans l'ordre des manches. */
  readonly explosions: readonly number[];
  /** Heure du dernier geste pris en compte, en millisecondes : sert à ignorer un double toucher. */
  readonly dernierGeste: number;
  readonly etape: Etape;
}
