import type { IdContrainte } from '../domaine/contraintes';
import type { Configuration, IdentifiantPaire, Partie } from '../domaine/types';

export type Etape =
  | { readonly phase: 'distribution'; readonly joueur: number; readonly motVu: boolean }
  | { readonly phase: 'indices'; readonly ordre: readonly number[] }
  | { readonly phase: 'vote' }
  | { readonly phase: 'revelation'; readonly joueur: number }
  | { readonly phase: 'devinette'; readonly joueur: number }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionIntrus {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  readonly partie: Partie;
  /** Historique de toutes les paires jouées, partie en cours comprise. */
  readonly pairesJouees: readonly IdentifiantPaire[];
  readonly tour: number;
  /** Contraintes tirées depuis le début de la partie, celle du tour en cours en dernier. Absent sans la variante. */
  readonly contraintes?: readonly IdContrainte[];
  readonly etape: Etape;
}
