import { configuration, figer } from '../domaine/aides-test';
import type { Configuration } from '../domaine/types';
import { commencer, demarrerSession, toucher } from './session';
import type { Instant, SessionPendule } from './types';

/** L'instant où l'on touche « Commencer » dans les tests : une heure murale et une horloge monotone. */
export const DEBUT: Instant = { murale: 1_700_000_000_000, monotone: 50_000 };

export const MINUTE = 60_000;

/** `millisecondes` après `instant`, sur les deux horloges. */
export function apres(millisecondes: number, instant: Instant = DEBUT): Instant {
  return { murale: instant.murale + millisecondes, monotone: instant.monotone + millisecondes };
}

/** L'exemple des règles : Léa a les blancs et 15 minutes, Bruno les noirs et 5 minutes. */
export function demarrer(surcharge: Partial<Configuration> = {}): SessionPendule {
  return figer(demarrerSession(configuration(surcharge)));
}

/** On touche « Commencer » à `DEBUT` : le temps de Léa s'écoule. */
export function commencee(surcharge: Partial<Configuration> = {}): SessionPendule {
  return figer(commencer(demarrer(surcharge), DEBUT));
}

/** Léa joue en 20 secondes et touche sa moitié : le temps de Bruno part. */
export function auTourDeBruno(surcharge: Partial<Configuration> = {}): SessionPendule {
  return figer(toucher(commencee(surcharge), 0, apres(20_000)));
}
