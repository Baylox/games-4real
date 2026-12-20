import type { Configuration } from './types';

/** Temps pendant lequel le chrono s'affiche après « Partir », avant de se cacher. */
export const DUREE_VISIBLE_EN_MS = 3_000;

/**
 * Temps pendant lequel le chrono s'affiche après « Partir » dans cette partie : aucun avec
 * l'option « Sans repère », absente des parties enregistrées avant elle.
 */
export function dureeVisibleEnMs(configuration: Pick<Configuration, 'sansRepere'>): number {
  return configuration.sansRepere === true ? 0 : DUREE_VISIBLE_EN_MS;
}

/**
 * Le temps d'un essai, en centièmes de seconde, arrondi au plus près : c'est ce temps que
 * l'écran affiche, et c'est lui qui compte. `depart` et `arret` viennent de la même horloge, en
 * millisecondes. Une horloge qui aurait reculé donne zéro, jamais un temps négatif.
 */
export function mesurer(depart: number, arret: number): number {
  return Math.max(0, Math.round((arret - depart) / 10));
}

/** L'écart entre un temps, en centièmes, et la cible, en secondes : en centièmes, toujours positif. */
export function ecartALaCible(centiemes: number, cibleEnSecondes: number): number {
  return Math.abs(centiemes - cibleEnSecondes * 100);
}

/**
 * Le temps, en centièmes, a dépassé la cible, en secondes : « Stop » touché après elle. Un temps
 * pile sur la cible ne l'a pas dépassée.
 */
export function aDepasseLaCible(centiemes: number, cibleEnSecondes: number): boolean {
  return centiemes > cibleEnSecondes * 100;
}

/** Un « pile » : moins d'un centième d'écart, soit un écart affiché de 0,00 s. */
export function estPile(ecartEnCentiemes: number): boolean {
  return ecartEnCentiemes < 1;
}
