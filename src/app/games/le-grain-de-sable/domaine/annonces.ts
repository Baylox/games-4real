import type { Ecart } from './types';

/** Une ligne de la liste montrée à la table : jamais à qui est l'écart. */
export interface LigneDeListe {
  readonly ecart: Ecart;
  /** Nombre de joueurs qui ont vraiment fait cet écart. */
  readonly nombre: number;
}

export interface LigneComparee extends LigneDeListe {
  /** Position de ceux qui disent avoir fait cet écart. */
  readonly joueurs: readonly number[];
}

/** Les écarts de la manche, du plus petit au plus grand : l'ordre de la tablée ne s'y lit pas. */
export function listeDesEcarts(ecarts: readonly Ecart[]): LigneDeListe[] {
  return [...new Set(ecarts)]
    .sort((a, b) => a - b)
    .map((ecart) => ({ ecart, nombre: ecarts.filter((autre) => autre === ecart).length }));
}

/** La liste, et sous chaque écart ceux qui le réclament : à la table de voir qui ment. */
export function comparer(ecarts: readonly Ecart[], annonces: readonly Ecart[]): LigneComparee[] {
  return listeDesEcarts(ecarts).map((ligne) => ({
    ...ligne,
    joueurs: annonces.flatMap((annonce, id) => (annonce === ligne.ecart ? [id] : [])),
  }));
}
