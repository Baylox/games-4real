import type { Horloge } from './types';

/** Le téléphone passe au voisin dans l'ordre de la tablée, et revient au premier après le dernier. */
export function joueurSuivant(joueur: number, nombreJoueurs: number): number {
  return (joueur + 1) % nombreJoueurs;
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
