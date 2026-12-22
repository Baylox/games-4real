import type { Accusation, Configuration, Tuyau } from '../domaine/types';

/** Ce que l'informateur dira pendant un appel : tiré d'avance, le même pour les deux camps. */
export interface Fiche {
  /** Deux questions, puis une réaction au tuyau. */
  readonly questions: readonly [string, string, string];
  /** Un petit jeu demandé en répondant à l'une des deux premières questions. */
  readonly jeu: { readonly question: 0 | 1; readonly texte: string };
}

export interface Appel {
  readonly joueur: number;
  /** Le vrai tuyau. */
  readonly tuyau: Tuyau;
  /** Ce qu'il en a raconté à la table, `null` tant qu'il n'a pas raccroché. */
  readonly recit: Tuyau | null;
}

/**
 * Les écrans d'un appel, dans le même ordre pour tous : question, question, tuyau, réaction, puis
 * le tuyau une dernière fois avant de raccrocher.
 */
export const ECRAN_DU_TUYAU = 2;
export const DERNIER_ECRAN = 4;

export type Tour = 1 | 2;

/** Le téléphone est posé et la table parle : on peut alors relire sa carte. */
export type EtapeDeTable =
  | { readonly phase: 'annonce' }
  | { readonly phase: 'debat' }
  | { readonly phase: 'accusation'; readonly tour: Tour };

export type Etape =
  /** Le téléphone fait le tour : chacun lit sa carte, `vu` dès qu'il l'a affichée. */
  | { readonly phase: 'cartes'; readonly joueur: number; readonly vu: boolean }
  | EtapeDeTable
  | {
      readonly phase: 'relecture';
      readonly retour: EtapeDeTable;
      readonly joueur: number | null;
    }
  /** Ça sonne chez `joueur` ; `tirage` : le téléphone l'a tiré au sort. */
  | { readonly phase: 'sonnerie'; readonly joueur: number; readonly tirage: boolean }
  /** Celui du dernier appel tient le téléphone. */
  | { readonly phase: 'appel'; readonly ecran: number }
  | { readonly phase: 'recit' }
  | { readonly phase: 'repondeur' }
  | { readonly phase: 'designation' }
  | { readonly phase: 'aube' }
  | { readonly phase: 'compte' }
  | { readonly phase: 'accuses'; readonly tour: Tour }
  /** Le téléphone rejoue la nuit, un appel après l'autre. */
  | { readonly phase: 'nuit'; readonly appel: number }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

/**
 * Une partie. Les personnes sont désignées par leur place : celle de `configuration.prenoms`, puis,
 * à 4 joueurs, celle du dormeur.
 */
export interface SessionNuit {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  readonly voleurs: readonly number[];
  /** Qui décroche au premier appel. */
  readonly premier: number;
  /** Une fiche par appel de la nuit. */
  readonly fiches: readonly Fiche[];
  /** Les appels déjà décrochés. */
  readonly appels: readonly Appel[];
  readonly repondeur: Tuyau | null;
  readonly accuses: Accusation | null;
  readonly etape: Etape;
}

/** Les phrases de l'informateur : toute la liste, ou ce que l'appareil en a déjà montré. */
export interface Listes {
  readonly questions: readonly string[];
  readonly reactions: readonly string[];
  readonly jeux: readonly string[];
}
