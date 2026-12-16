import type { Alea, Horloge } from './types';

/** La mèche brûle un temps secret, entre ces deux durées, en millisecondes. */
export const DUREE_MINIMALE_MECHE = 20_000;
export const DUREE_MAXIMALE_MECHE = 60_000;

/** Durée entière en millisecondes, bornes comprises. */
export function tirerDureeDeMeche(alea: Alea): number {
  const etendue = DUREE_MAXIMALE_MECHE - DUREE_MINIMALE_MECHE + 1;
  return DUREE_MINIMALE_MECHE + Math.floor(alea() * etendue);
}

/** Heure de l'explosion d'une mèche allumée maintenant, en millisecondes comme l'horloge. */
export function heureDExplosion(alea: Alea, horloge: Horloge): number {
  return horloge() + tirerDureeDeMeche(alea);
}

/** Seule question qu'on pose à l'heure de l'explosion : jamais « dans combien de temps ? ». */
export function aExplose(heureExplosion: number, horloge: Horloge): boolean {
  return horloge() >= heureExplosion;
}
