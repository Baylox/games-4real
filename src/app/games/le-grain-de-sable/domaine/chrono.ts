import type { Ecart } from './types';

/** Les cibles, en secondes, dans l'ordre des manches : une partie en compte autant. */
export const CIBLES = [8, 12, 16] as const;

export const NOMBRE_DE_MANCHES = CIBLES.length;

/**
 * Secondes pendant lesquelles l'essai continue après la cible, et plus grand écart mesuré. L'écran
 * ne change qu'à ce moment-là, que « Stop » ait été touché tôt, tard ou jamais : la durée d'un
 * essai n'apprend rien à la table.
 */
export const SECONDES_APRES_LA_CIBLE = 3;

/** Un écart se compte en demi-secondes. */
const DEMI_SECONDE_EN_MS = 500;
const DEMIES_PAR_SECONDE = 2;

/** L'écart de 3 secondes ou plus, en demi-secondes. */
export const ECART_MAXIMUM: Ecart = SECONDES_APRES_LA_CIBLE * DEMIES_PAR_SECONDE;

/** À partir de cet écart, 2 secondes, un joueur a posé un grain de sable. */
export const ECART_D_UN_GRAIN: Ecart = 2 * DEMIES_PAR_SECONDE;

/** La cible de la manche `manche`, comptée à partir de 1. */
export function cibleDeLaManche(manche: number): number {
  return CIBLES[(manche - 1) % CIBLES.length];
}

/** Durée d'un essai, en millisecondes, de « Partir » à la lecture de l'écart. */
export function dureeDeLEssai(cibleEnSecondes: number): number {
  return (cibleEnSecondes + SECONDES_APRES_LA_CIBLE) * 1_000;
}

/** L'écart d'un essai arrêté `dureeEnMs` après « Partir », à la demi-seconde la plus proche. */
export function ecartDUnEssai(dureeEnMs: number, cibleEnSecondes: number): Ecart {
  const ecartEnMs = Math.abs(dureeEnMs - cibleEnSecondes * 1_000);
  return Math.min(ECART_MAXIMUM, Math.round(ecartEnMs / DEMI_SECONDE_EN_MS));
}

export function estUnGrain(ecart: Ecart): boolean {
  return ecart >= ECART_D_UN_GRAIN;
}

/** Une manche propre : aucun grain de sable. */
export function mancheEstPropre(ecarts: readonly Ecart[]): boolean {
  return !ecarts.some(estUnGrain);
}
