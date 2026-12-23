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

export interface Piege {
  readonly joueur: number;
  /** Les complices qui l'ont pris pour l'autre. */
  readonly trompes: readonly number[];
}

/** Les innocents qui ont trompé le plus de complices, ex æquo compris. Vide si aucun ne s'est trompé. */
export function plusBeauxPieges(complices: Paire, votes: readonly Paire[]): Piege[] {
  const pieges = votes
    .map(
      (_, joueur): Piege => ({
        joueur,
        trompes: complices.filter((complice) => votes[complice].includes(joueur)),
      }),
    )
    .filter(({ joueur, trompes }) => !complices.includes(joueur) && trompes.length > 0);
  const record = Math.max(...pieges.map(({ trompes }) => trompes.length));
  return pieges.filter(({ trompes }) => trompes.length === record);
}
