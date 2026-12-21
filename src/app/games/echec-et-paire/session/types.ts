import type { Instant } from '../../la-pendule/domaine/horloge';
import type { Duel, EffetAccusation, EffetPrise } from '../domaine/duel';
import type { Configuration, Joueur } from '../domaine/types';

export type { Instant };

/** Comment la partie s'est finie : paire prise, temps tombé, mat ou abandon, ou nulle. */
export type Issue =
  | { readonly comment: 'paire'; readonly gagnant: Joueur }
  | { readonly comment: 'temps'; readonly gagnant: Joueur }
  | { readonly comment: 'mat'; readonly gagnant: Joueur }
  | { readonly comment: 'nulle' };

/** Ce qu'on déclare au téléphone avec « Fin de partie », comme à La pendule d’échecs. */
export type Declaration = Extract<Issue, { readonly comment: 'mat' | 'nulle' }>;

/** La dernière annonce du téléphone, affichée sur les deux moitiés, et le joueur qui l'a causée. */
export interface Annonce {
  readonly effet: Exclude<EffetPrise, 'paire-prise'> | EffetAccusation;
  readonly joueur: Joueur;
}

export type Etape =
  /**
   * Chacun découvre sa paire, les blancs d'abord : « Passe le téléphone à … » (`enMain` faux),
   * puis, après « C’est moi », la paire à l'appui maintenu.
   */
  | { readonly phase: 'decouverte'; readonly joueur: Joueur; readonly enMain: boolean }
  /** La pendule attend « Commencer ». */
  | { readonly phase: 'pret' }
  /**
   * `joueur` a le trait depuis `debut` ; avec la pendule, son temps s'écoule. Une seule action
   * par tour : `priseDeclaree`, il a déjà déclaré sa prise de ce tour ; `accusationFaite`, il a
   * déjà accusé. Jamais les deux. `accusationFaite` est absent des parties enregistrées avant
   * cette règle : aucune accusation ce tour-ci.
   */
  | {
      readonly phase: 'tour';
      readonly joueur: Joueur;
      readonly debut: Instant;
      readonly priseDeclaree: boolean;
      readonly accusationFaite?: boolean;
    }
  /** Les deux temps sont arrêtés ; `joueur` a le trait, et garde l'action de son tour. */
  | {
      readonly phase: 'pause';
      readonly joueur: Joueur;
      readonly apresRechargement: boolean;
      readonly priseDeclaree: boolean;
      readonly accusationFaite?: boolean;
    }
  | { readonly phase: 'fin'; readonly issue: Issue };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionPaire {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** Les paires secrètes, les prises, les accusations : ce que le téléphone garde et tranche. */
  readonly duel: Duel;
  /**
   * Le temps restant de chacun, en millisecondes, dans l'ordre de `configuration.prenoms`. Pendant
   * un tour, celui du joueur au trait est compté au début du tour. Sans la pendule, il ne bouge pas.
   */
  readonly restants: readonly number[];
  readonly annonce: Annonce | null;
  readonly etape: Etape;
}
