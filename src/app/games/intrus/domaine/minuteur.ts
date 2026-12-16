import type { Horloge } from './types';

/** Variante « minuteur de discussion » : durées proposées, en minutes. */
export const DUREES_MINUTEUR = [1, 2, 3] as const;

export type DureeMinuteur = (typeof DUREES_MINUTEUR)[number];

const MILLISECONDES_PAR_MINUTE = 60_000;

export function estDureeMinuteur(valeur: unknown): valeur is DureeMinuteur {
  return DUREES_MINUTEUR.includes(valeur as DureeMinuteur);
}

/** Heure de fin d'une discussion qui commence maintenant, en millisecondes comme l'horloge. */
export function finDeDiscussion(duree: DureeMinuteur, horloge: Horloge): number {
  return horloge() + duree * MILLISECONDES_PAR_MINUTE;
}

/** Secondes à afficher : une seconde entamée compte encore, et le compte s'arrête à zéro. */
export function secondesRestantes(fin: number, horloge: Horloge): number {
  return Math.max(0, Math.ceil((fin - horloge()) / 1000));
}
