import type { Horloge } from './types';

/** Variante « indices chronométrés » : le temps de chacun pour donner son indice. */
export const DUREE_INDICE_EN_SECONDES = 10;

export interface TempsDeParole {
  /** Secondes à afficher : une seconde entamée compte encore, et le compte s'arrête à zéro. */
  readonly restantes: number;
  /** Secondes pleines écoulées après la fin du temps, `0` tant qu'elles ne sont pas entamées. */
  readonly depassement: number;
}

/** Où en est le chrono de celui qui parle, parti à `debut` (en millisecondes, comme l'horloge). */
export function tempsDeParole(debut: number, horloge: Horloge): TempsDeParole {
  const ecoule = Math.max(0, horloge() - debut);
  const duree = DUREE_INDICE_EN_SECONDES * 1000;
  return {
    restantes: Math.max(0, Math.ceil((duree - ecoule) / 1000)),
    depassement: Math.max(0, Math.floor((ecoule - duree) / 1000)),
  };
}
