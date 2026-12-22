import type { Camp, Paire } from './types';

export interface Verdict {
  readonly vainqueur: Camp;
  /** Les complices qui ont touché leur prénom et celui de l'autre. */
  readonly trouveurs: readonly number[];
  /** Les innocents qui ont touché les deux complices, dans l'ordre de la tablée. */
  readonly temoins: readonly number[];
}

export function estLaBonnePaire(complices: Paire, vote: Paire): boolean {
  return complices.every((complice) => vote.includes(complice));
}

/**
 * Les complices gagnent s'ils sont plus nombreux que les innocents à avoir trouvé la paire ; à
 * égalité, les innocents gagnent. La même règle pour toutes les tablées.
 *
 * `votes` : les deux prénoms touchés par chaque joueur, dans l'ordre de la tablée.
 */
export function verdict(complices: Paire, votes: readonly Paire[]): Verdict {
  const ontTrouve = votes.flatMap((vote, joueur) =>
    estLaBonnePaire(complices, vote) ? [joueur] : [],
  );
  const trouveurs = ontTrouve.filter((joueur) => complices.includes(joueur));
  const temoins = ontTrouve.filter((joueur) => !complices.includes(joueur));
  return {
    vainqueur: trouveurs.length > temoins.length ? 'complices' : 'innocents',
    trouveurs,
    temoins,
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
