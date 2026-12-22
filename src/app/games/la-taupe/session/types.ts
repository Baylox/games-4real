import type { Instant } from '../../la-pendule/domaine/horloge';
import type { Camp, Configuration } from '../domaine/types';

export type { Instant } from '../../la-pendule/domaine/horloge';

/** Comment un camp a perdu aux échecs : temps tombé, ou mat ou abandon. */
export interface Defaite {
  readonly comment: 'temps' | 'mat';
  readonly battu: Camp;
}

export type Issue = Defaite | { readonly comment: 'nulle' };

/** Ce qu'on déclare au téléphone avec « Fin de partie ». Le temps tombé, lui, se constate. */
export type Declaration =
  | { readonly comment: 'mat'; readonly gagnant: Camp }
  | { readonly comment: 'nulle' };

/**
 * Le déroulé d'une partie. `coup` : le nombre de coups déjà joués, qui dit à qui de jouer.
 * `arrivee` : l'heure murale où l'écran est apparu, pour ignorer un double toucher.
 */
export type Etape =
  /** Le téléphone passe entre les quatre joueurs, qui lisent leur rôle. */
  | {
      readonly phase: 'roles';
      readonly joueur: number;
      readonly vu: boolean;
      readonly arrivee: number;
    }
  /** La pendule attend « Commencer ». */
  | { readonly phase: 'pret' }
  | { readonly phase: 'tour'; readonly coup: number; readonly debut: Instant }
  | { readonly phase: 'pause'; readonly coup: number; readonly apresRechargement: boolean }
  /** Pendule arrêtée pour un juré : `null` tant qu'aucun n'a pris la parole. */
  | { readonly phase: 'question'; readonly coup: number; readonly jure: number | null }
  /** Le camp battu se défend. `debut` : l'heure murale du début du débat. */
  | {
      readonly phase: 'jugement';
      readonly issue: Defaite;
      readonly coup: number;
      readonly debut: number;
    }
  /** Les vainqueurs puis les jurés votent en secret : la place du battu désigné par chacun. */
  | {
      readonly phase: 'vote';
      readonly issue: Defaite;
      readonly votes: readonly number[];
      readonly arrivee: number;
    }
  /** Tout est joué, rien n'est révélé : on pose le téléphone au milieu de la table. */
  | {
      readonly phase: 'depouillement';
      readonly issue: Issue;
      readonly coup: number;
      readonly votes: readonly number[];
      readonly arrivee: number;
    }
  | {
      readonly phase: 'fin';
      readonly issue: Issue;
      readonly votes: readonly number[];
      readonly arrivee: number;
    };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

/** Questions que chaque juré peut poser dans la partie. */
export const QUESTIONS_PAR_JURE = 2;

/** Le débat, en millisecondes : un repère, il ne bloque ni ne force le vote. */
export const DUREE_DU_DEBAT_EN_MS = 120_000;

export interface SessionTaupe {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** La place de la taupe, de 0 à 3. */
  readonly taupe: number;
  /** Le temps restant des blancs, puis des noirs, en millisecondes, au début du tour en cours. */
  readonly restants: readonly number[];
  /** Le temps pris par chacun des quatre joueurs, en millisecondes. */
  readonly tempsPris: readonly number[];
  /** Les questions déjà posées par chaque juré, dans l'ordre de la table. */
  readonly questions: readonly number[];
  readonly etape: Etape;
}
