import { aDepasseLaCible, ecartALaCible, estPile } from './temps';

/** Les points du plus proche de la cible, du deuxième et du troisième. Les suivants ne marquent rien. */
export const POINTS_PAR_RANG = [3, 2, 1] as const;

/** Ce que marque en plus un « pile ». */
export const POINTS_DU_PILE = 3;

export interface PlaceDansLaManche {
  /**
   * 1 pour le plus proche. Des ex æquo ont le même rang, et le rang suivant est sauté. `null` pour
   * qui a dépassé la cible avec l'option « Sans dépasser » : il n'est pas classé.
   */
  readonly rang: number | null;
  readonly points: number;
  readonly pile: boolean;
}

const HORS_CLASSEMENT: PlaceDansLaManche = { rang: null, points: 0, pile: false };

/**
 * Classe la manche d'après l'écart de chacun à la cible, en centièmes, dans l'ordre de la tablée.
 * Le rang d'un joueur, c'est 1 plus le nombre de joueurs classés strictement plus proches que lui.
 * `depasses` marque ceux qui ont dépassé la cible avec « Sans dépasser » : ni rang, ni point.
 */
export function classerLaManche(
  ecarts: readonly number[],
  depasses: readonly boolean[] = [],
): PlaceDansLaManche[] {
  const classes = ecarts.filter((_, joueur) => depasses[joueur] !== true);
  return ecarts.map((ecart, joueur) => {
    if (depasses[joueur] === true) {
      return HORS_CLASSEMENT;
    }
    const rang = 1 + classes.filter((autre) => autre < ecart).length;
    const pile = estPile(ecart);
    return {
      rang,
      points: (POINTS_PAR_RANG[rang - 1] ?? 0) + (pile ? POINTS_DU_PILE : 0),
      pile,
    };
  });
}

/**
 * Pour chaque temps de la manche, en centièmes, dans l'ordre de la tablée : a-t-il dépassé la
 * cible, en secondes, avec « Sans dépasser » ? Sans l'option, personne ne dépasse.
 */
export function depassementsDeLaManche(
  temps: readonly number[],
  cibleEnSecondes: number,
  sansDepasser: boolean,
): boolean[] {
  return temps.map((valeur) => sansDepasser && aDepasseLaCible(valeur, cibleEnSecondes));
}

/**
 * Classe la manche d'après les temps, en centièmes, et la cible, en secondes. Avec `sansDepasser`,
 * qui a touché « Stop » après la cible ne marque rien et n'est pas classé.
 */
export function classerLesTemps(
  temps: readonly number[],
  cibleEnSecondes: number,
  sansDepasser = false,
): PlaceDansLaManche[] {
  return classerLaManche(
    temps.map((valeur) => ecartALaCible(valeur, cibleEnSecondes)),
    depassementsDeLaManche(temps, cibleEnSecondes, sansDepasser),
  );
}

/**
 * Le total de chaque joueur, d'après les écarts de chaque manche jouée, et ceux qui ont dépassé la
 * cible à chaque manche avec « Sans dépasser ».
 */
export function pointsDeLaPartie(
  nombreJoueurs: number,
  ecartsDesManches: readonly (readonly number[])[],
  depassesDesManches: readonly (readonly boolean[])[] = [],
): number[] {
  const totaux = Array.from({ length: nombreJoueurs }, () => 0);
  ecartsDesManches.forEach((ecarts, manche) => {
    classerLaManche(ecarts, depassesDesManches[manche]).forEach(({ points }, joueur) => {
      totaux[joueur] += points;
    });
  });
  return totaux;
}
