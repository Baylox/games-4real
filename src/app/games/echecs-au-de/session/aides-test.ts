import { configuration, figer, toujours } from '../domaine/aides-test';
import type { Configuration } from '../domaine/types';
import { coupJoue, demarrerSession, lancerLeDe } from './session';
import type { SessionEchecsAuDe } from './types';

/** L'heure du premier lancer dans les tests, en millisecondes. */
export const DEBUT = 1_700_000_000_000;

/** Assez longtemps après un lancer pour que le toucher suivant compte. */
export const PLUS_TARD = 2_000;

/** Les hasards qui font tirer chaque pièce. */
export const HASARD = {
  pion: toujours(0),
  cavalier: toujours(0.2),
  fou: toujours(0.4),
  tour: toujours(0.5),
  dame: toujours(0.7),
  roi: toujours(0.9),
} as const;

/** L'exemple des règles : Léa a les blancs, Bruno les noirs ; Léa a le trait. */
export function demarrer(surcharge: Partial<Configuration> = {}): SessionEchecsAuDe {
  return figer(demarrerSession(configuration(surcharge)));
}

/** Léa lance le dé à `DEBUT` : « Cavalier ». */
export function cavalierTire(): SessionEchecsAuDe {
  return figer(lancerLeDe(demarrer(), HASARD.cavalier, DEBUT));
}

/** Léa a joué son cavalier : Bruno a le trait, un tour est joué. */
export function auTourDeBruno(): SessionEchecsAuDe {
  return figer(coupJoue(cavalierTire(), DEBUT + PLUS_TARD));
}
