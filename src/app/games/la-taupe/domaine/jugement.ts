import type { Alea, Camp } from './types';

/** Joueurs à l'échiquier ; leur place dans la table donne leur ordre de jeu et leur camp. */
export const JOUEURS_A_L_ECHIQUIER = 4;

export const campDe = (joueur: number): Camp => (joueur % 2 === 0 ? 0 : 1);

export const campAdverse = (camp: Camp): Camp => (camp === 0 ? 1 : 0);

/** Les deux partenaires d'un camp, dans l'ordre où ils jouent. */
export const joueursDuCamp = (camp: Camp): readonly [number, number] => [camp, camp + 2];

/** La taupe, tirée parmi les quatre joueurs : jamais un juré. */
export function tirerTaupe(alea: Alea): number {
  return Math.floor(alea() * JOUEURS_A_L_ECHIQUIER);
}

/** Les deux joueurs jugés : le camp qui a perdu aux échecs, que la taupe y soit ou non. */
export const battus = joueursDuCamp;

/** Ceux qui votent : les deux vainqueurs, puis les jurés. */
export function votants(battu: Camp, joueurs: number): number[] {
  const jures = Array.from(
    { length: joueurs - JOUEURS_A_L_ECHIQUIER },
    (_, rang) => JOUEURS_A_L_ECHIQUIER + rang,
  );
  return [...joueursDuCamp(campAdverse(battu)), ...jures];
}

/**
 * Le sort de la taupe : démasquée, échappée, ratée (son camp a gagné aux échecs), ou partie nulle.
 */
export type Sort = 'demasquee' | 'echappee' | 'ratee' | 'nulle';

export interface Verdict {
  readonly sort: Sort;
  /** Les places des gagnants, dans l'ordre de la table. */
  readonly gagnants: readonly number[];
}

/**
 * Qui a gagné. `battu` : le camp qui a perdu aux échecs, `null` pour une nulle. `votes` : pour
 * chaque votant, la place du battu qu'il a désigné.
 */
export function verdict(partie: {
  readonly taupe: number;
  readonly joueurs: number;
  readonly battu: Camp | null;
  readonly votes: readonly number[];
}): Verdict {
  const { taupe, joueurs, battu, votes } = partie;
  if (battu === null) {
    return { sort: 'nulle', gagnants: [] };
  }
  const partenaire = (taupe + 2) % JOUEURS_A_L_ECHIQUIER;
  if (campDe(taupe) !== battu) {
    return { sort: 'ratee', gagnants: [partenaire] };
  }
  const voix = (suspect: number): number => votes.filter((vote) => vote === suspect).length;
  if (voix(taupe) > voix(partenaire)) {
    const autres = Array.from({ length: joueurs }, (_, place) => place);
    return { sort: 'demasquee', gagnants: autres.filter((place) => place !== taupe) };
  }
  return { sort: 'echappee', gagnants: [taupe] };
}
