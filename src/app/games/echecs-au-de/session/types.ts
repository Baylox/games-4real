import type { Instant } from '../../la-pendule/domaine/horloge';
import type { Configuration, Joueur, Piece } from '../domaine/types';

export type { Instant };

/**
 * L'heure d'un geste : un `Instant`, lu sur les deux horloges, ou l'heure murale seule, en
 * millisecondes, qui vaut alors pour les deux (parties sans la pendule, tests).
 */
export type Moment = Instant | number;

/**
 * Comment la partie s'est finie : roi pris ou abandon (un vainqueur), temps tombé avec la pendule
 * (l'adversaire gagne), ou nulle.
 */
export type Issue =
  | { readonly comment: 'victoire'; readonly gagnant: Joueur }
  | { readonly comment: 'temps'; readonly gagnant: Joueur }
  | { readonly comment: 'nulle' };

/** Ce qu'on déclare au téléphone avec « Fin de partie » : le temps tombé, lui, se constate. */
export type Declaration = Extract<Issue, { readonly comment: 'victoire' | 'nulle' }>;

/** Le dé du tour en cours, gardé pendant une pause. */
interface Tirage {
  readonly joueur: Joueur;
  readonly piece: Piece | null;
  readonly lanceA: number | null;
  /**
   * Les pièces déclarées bloquées par « Relancer » pendant ce tour, dans l'ordre : le dé ne les
   * redonne plus avant « Coup joué ». Absent tant qu'on n'a pas relancé, et dans les parties
   * enregistrées avant cette liste : aucune pièce écartée.
   */
  readonly ecartees?: readonly Piece[];
}

export type Etape =
  /** Avec la pendule, avant « Commencer » : les blancs ont le trait, aucun temps ne s'écoule. */
  | { readonly phase: 'pret' }
  /**
   * `joueur` a le trait. Avant « Lancer le dé », `piece` et `lanceA` valent `null` ; après, la
   * pièce tirée et l'heure murale du lancer, en millisecondes, gardées jusqu'à la fin du tour.
   * « Relancer » les remplace par la pièce relancée et l'heure de la relance.
   */
  | (Tirage & {
      readonly phase: 'tour';
      /**
       * L'heure, en millisecondes, du « Coup joué » qui a donné le trait, gardée jusqu'au lancer :
       * « Lancer le dé » est ignoré pendant une demi-seconde, pour qu'un double toucher sur
       * « Coup joué » ne lance pas le dé de l'adversaire. Absente au premier tour, après une pause,
       * et dans les parties enregistrées avant ce délai : le lancer est libre.
       */
      readonly coupJoueA?: number;
      /**
       * Avec la pendule, l'instant où le temps du joueur au trait s'est mis à couler : début du
       * tour ou reprise. Absent sans la pendule.
       */
      readonly debut?: Instant;
    })
  /** Avec la pendule, les deux temps sont arrêtés ; le dé du tour est gardé tel quel. */
  | (Tirage & { readonly phase: 'pause'; readonly apresRechargement: boolean })
  | { readonly phase: 'fin'; readonly issue: Issue };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionEchecsAuDe {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /**
   * Les tours finis par « Coup joué », des deux joueurs. « Relancer » n'en compte pas. Les parties
   * enregistrées avant « Relancer » comptaient aussi les tours passés : elles se relisent telles
   * quelles.
   */
  readonly tours: number;
  /**
   * Avec la pendule, le temps restant de chacun, en millisecondes, dans l'ordre de
   * `configuration.prenoms`. Pendant un tour, celui du joueur au trait est compté à `debut`.
   * Absent sans la pendule.
   */
  readonly restants?: readonly number[];
  readonly etape: Etape;
}
