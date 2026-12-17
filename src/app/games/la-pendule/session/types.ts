import type { Instant } from '../domaine/horloge';
import type { Configuration, Joueur } from '../domaine/types';

export type { Instant } from '../domaine/horloge';

/** Comment la partie s'est finie : temps tombé, mat ou abandon, ou nulle. */
export type Issue =
  | { readonly comment: 'temps'; readonly gagnant: Joueur }
  | { readonly comment: 'mat'; readonly gagnant: Joueur }
  | { readonly comment: 'nulle' };

/** Ce qu'on déclare au téléphone avec « Fin de partie ». Le temps tombé, lui, se constate. */
export type Declaration = Exclude<Issue, { readonly comment: 'temps' }>;

export type Etape =
  /** La pendule attend « Commencer ». */
  | { readonly phase: 'pret' }
  /** Le temps de `joueur` s'écoule depuis `debut`, instant où son tour a commencé ou repris. */
  | { readonly phase: 'tour'; readonly joueur: Joueur; readonly debut: Instant }
  /**
   * Les deux temps sont arrêtés ; `joueur` a le trait. `apresRechargement` : la pause vient d'un
   * rechargement de la page, l'écran le dit.
   */
  | { readonly phase: 'pause'; readonly joueur: Joueur; readonly apresRechargement: boolean }
  | { readonly phase: 'fin'; readonly issue: Issue };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionPendule {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /**
   * Le temps restant de chacun, en millisecondes, dans l'ordre de `configuration.prenoms`. Pendant
   * un tour, celui du joueur au trait est compté au début du tour : `restantsA` décompte le reste.
   */
  readonly restants: readonly number[];
  readonly etape: Etape;
}
