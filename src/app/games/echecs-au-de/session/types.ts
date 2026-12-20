import type { Configuration, Joueur, Piece } from '../domaine/types';

/** Comment la partie s'est finie : roi pris ou abandon (un vainqueur), ou nulle. */
export type Issue =
  | { readonly comment: 'victoire'; readonly gagnant: Joueur }
  | { readonly comment: 'nulle' };

export type Etape =
  /**
   * `joueur` a le trait. Avant « Lancer le dé », `piece` et `lanceA` valent `null` ; après, la
   * pièce tirée et l'heure du lancer, en millisecondes, gardées jusqu'à la fin du tour.
   */
  | {
      readonly phase: 'tour';
      readonly joueur: Joueur;
      readonly piece: Piece | null;
      readonly lanceA: number | null;
    }
  | { readonly phase: 'fin'; readonly issue: Issue };

export type Phase = Etape['phase'];

export const VERSION_SESSION = 1;

export interface SessionEchecsAuDe {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** Les tours finis, « Coup joué » ou « Je ne peux pas la jouer », des deux joueurs. */
  readonly tours: number;
  readonly etape: Etape;
}
