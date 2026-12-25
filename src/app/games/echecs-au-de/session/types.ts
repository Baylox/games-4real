import type { Configuration, Joueur, Piece } from '../domaine/types';

/** Comment la partie s'est finie : roi pris ou abandon (un vainqueur), ou nulle. */
export type Issue =
  | { readonly comment: 'victoire'; readonly gagnant: Joueur }
  | { readonly comment: 'nulle' };

export type Etape =
  /**
   * `joueur` a le trait. Avant « Lancer le dé », `piece` et `lanceA` valent `null` ; après, la
   * pièce tirée et l'heure du lancer, en millisecondes, gardées jusqu'à la fin du tour. « Relancer »
   * les remplace par la pièce relancée et l'heure de la relance.
   */
  | {
      readonly phase: 'tour';
      readonly joueur: Joueur;
      readonly piece: Piece | null;
      readonly lanceA: number | null;
      /**
       * Les pièces déclarées bloquées par « Relancer » pendant ce tour, dans l'ordre : le dé ne les
       * redonne plus avant « Coup joué ». Absent tant qu'on n'a pas relancé, et dans les parties
       * enregistrées avant cette liste : aucune pièce écartée.
       */
      readonly ecartees?: readonly Piece[];
      /**
       * L'heure, en millisecondes, du « Coup joué » qui a donné le trait, gardée jusqu'au lancer :
       * « Lancer le dé » est ignoré pendant une demi-seconde, pour qu'un double toucher sur
       * « Coup joué » ne lance pas le dé de l'adversaire. Absente au premier tour, et dans les
       * parties enregistrées avant ce délai : le lancer est libre.
       */
      readonly coupJoueA?: number;
    }
  | { readonly phase: 'fin'; readonly issue: Issue };

export type Phase = Etape['phase'];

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
  readonly etape: Etape;
}
