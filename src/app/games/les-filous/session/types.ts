import type { Accusation, Configuration, Contrat, Offre } from '../domaine/types';

export type Etape =
  /** Les cartes se distribuent sur la table ; le téléphone attend. */
  | { readonly phase: 'donne' }
  /** Le téléphone fait le tour : `joueur` garde un de ses deux contrats. */
  | { readonly phase: 'choix'; readonly joueur: number }
  /** Chacun annonce un contrat à voix haute, vrai ou faux, et le touche. */
  | { readonly phase: 'annonces' }
  /** Les plis se jouent sur la table ; qui ramasse touche son prénom. */
  | { readonly phase: 'plis' }
  /** Les six plis sont notés : la table vérifie, et corrige s'il le faut. */
  | { readonly phase: 'compte' }
  | { readonly phase: 'debat' }
  /** Le téléphone refait le tour : `joueur` accuse quelqu'un en secret. */
  | { readonly phase: 'accusation'; readonly joueur: number }
  /** Qui accuse `joueur`, et de quoi : son contrat reste caché encore un instant. */
  | { readonly phase: 'soupcons'; readonly joueur: number }
  /** Le contrat de `joueur` se dévoile devant toute la table. */
  | { readonly phase: 'revelation'; readonly joueur: number }
  | { readonly phase: 'bilan' }
  | { readonly phase: 'fin' };

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

/** 2 : les manches rapportent des points. Une partie d'avant ne se reprend pas. */
export const VERSION_SESSION = 2;

/** Une manche, au fur et à mesure qu'elle se joue. Un `null` : ce joueur n'est pas encore passé. */
export interface Manche {
  /** Qui joue la première carte. Le téléphone aussi fait le tour à partir de lui. */
  readonly premier: number;
  readonly offres: readonly Offre[];
  readonly contrats: readonly (Contrat | null)[];
  /** Absent d'une manche commencée avant que le téléphone note les annonces : ancien décompte. */
  readonly annonces?: readonly (Contrat | null)[];
  /** Le joueur qui a ramassé chaque pli, dans l'ordre. */
  readonly plis: readonly number[];
  readonly accusations: readonly (Accusation | null)[];
}

/** Une partie. Les joueurs sont désignés par leur position dans `configuration.prenoms`. */
export interface SessionFilous {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  /** Les manches, celle en cours comprise. */
  readonly manches: readonly Manche[];
  readonly etape: Etape;
}
