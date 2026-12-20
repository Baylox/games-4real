import type { Alea, Horloge, Sens } from './types';

export const SENS_PAR_DEFAUT: Sens = 'tablee';

/** Avec « Demi-tour », la part des « Passé ! » qui inversent le sens du passage. */
export const CHANCE_DE_DEMI_TOUR = 1 / 5;

export function estSens(valeur: unknown): valeur is Sens {
  return valeur === 'tablee' || valeur === 'inverse';
}

/**
 * Le téléphone passe au voisin : dans l'ordre de la tablée, en revenant au premier après le
 * dernier, ou à rebours dans le sens inverse, en revenant au dernier après le premier.
 */
export function joueurSuivant(
  joueur: number,
  nombreJoueurs: number,
  sens: Sens = SENS_PAR_DEFAUT,
): number {
  const pas = sens === 'inverse' ? nombreJoueurs - 1 : 1;
  return (joueur + pas) % nombreJoueurs;
}

/**
 * Le voisin suivant parmi les seuls joueurs `enLice` (pendant un départage) : on saute les
 * autres, dans le sens du passage. Sans personne en lice, le simple voisin.
 */
export function joueurSuivantParmi(
  joueur: number,
  nombreJoueurs: number,
  sens: Sens,
  enLice: readonly number[],
): number {
  let suivant = joueurSuivant(joueur, nombreJoueurs, sens);
  for (let tour = 1; tour < nombreJoueurs && !enLice.includes(suivant); tour++) {
    suivant = joueurSuivant(suivant, nombreJoueurs, sens);
  }
  return enLice.includes(suivant) ? suivant : joueurSuivant(joueur, nombreJoueurs, sens);
}

/**
 * Le sens après un « Passé ! ». Sans l'option, il ne change jamais et rien n'est tiré ; avec,
 * un tirage sous `CHANCE_DE_DEMI_TOUR` l'inverse.
 */
export function sensApresPassage(sens: Sens, demiTour: boolean, alea: Alea): Sens {
  if (!demiTour || alea() >= CHANCE_DE_DEMI_TOUR) {
    return sens;
  }
  return sens === 'inverse' ? 'tablee' : 'inverse';
}

/** Délai, en millisecondes, pendant lequel un second toucher est pris pour une maladresse. */
export const DELAI_ENTRE_DEUX_TOUCHERS = 500;

/**
 * Vrai si ce toucher suit de trop près le geste précédent. Une horloge qui a reculé ne bloque
 * rien : le toucher est alors accepté.
 */
export function toucherTropRapproche(dernierGeste: number, horloge: Horloge): boolean {
  const ecart = horloge() - dernierGeste;
  return ecart >= 0 && ecart < DELAI_ENTRE_DEUX_TOUCHERS;
}
