import type { Camp, Paire } from './types';

/** À partir de cette tablée, il faut un innocent de plus pour démasquer les complices. */
export const GRANDE_TABLEE = 7;

export function innocentsRequis(nombreDeJoueurs: number): number {
  return nombreDeJoueurs >= GRANDE_TABLEE ? 3 : 2;
}

export interface Verdict {
  readonly vainqueur: Camp;
  /** Vrai si chaque complice a touché son prénom et celui de l'autre. */
  readonly seSontTrouves: boolean;
  /** Les innocents qui ont touché les deux complices, dans l'ordre de la tablée. */
  readonly temoins: readonly number[];
  /** Le nombre de témoins qu'il fallait pour démasquer les complices. */
  readonly requis: number;
}

export function estLaBonnePaire(complices: Paire, vote: Paire): boolean {
  return complices.every((complice) => vote.includes(complice));
}

/** `votes` : les deux prénoms touchés par chaque joueur, dans l'ordre de la tablée. */
export function verdict(complices: Paire, votes: readonly Paire[]): Verdict {
  const ontTrouve = votes.flatMap((vote, joueur) =>
    estLaBonnePaire(complices, vote) ? [joueur] : [],
  );
  const temoins = ontTrouve.filter((joueur) => !complices.includes(joueur));
  const seSontTrouves = complices.every((complice) => ontTrouve.includes(complice));
  const requis = innocentsRequis(votes.length);
  return {
    vainqueur: seSontTrouves && temoins.length < requis ? 'complices' : 'innocents',
    seSontTrouves,
    temoins,
    requis,
  };
}

export interface Bluff {
  readonly joueur: number;
  /** Les complices qui l'ont pris pour l'autre. */
  readonly trompes: readonly number[];
  /** Combien d'autres innocents l'ont soupçonné. */
  readonly soupcons: number;
}

/**
 * Les innocents qui ont le mieux menti, ex æquo compris : ceux qui ont trompé le plus de complices,
 * puis ceux que les autres innocents ont le plus soupçonnés. Vide si personne n'a trompé personne.
 */
export function meilleursBluffs(complices: Paire, votes: readonly Paire[]): Bluff[] {
  const bluffs = votes
    .map((_, joueur): Bluff => {
      const soupconneurs = votes.flatMap((vote, votant) =>
        votant !== joueur && vote.includes(joueur) ? [votant] : [],
      );
      const trompes = soupconneurs.filter((votant) => complices.includes(votant));
      return { joueur, trompes, soupcons: soupconneurs.length - trompes.length };
    })
    .filter(({ joueur }) => !complices.includes(joueur));
  const [meilleur] = [...bluffs].sort(
    (a, b) => b.trompes.length - a.trompes.length || b.soupcons - a.soupcons,
  );
  if (meilleur.trompes.length === 0 && meilleur.soupcons === 0) {
    return [];
  }
  return bluffs.filter(
    ({ trompes, soupcons }) =>
      trompes.length === meilleur.trompes.length && soupcons === meilleur.soupcons,
  );
}
