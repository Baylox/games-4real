import { aleaDesPaires, configuration, figer } from '../domaine/aides-test';
import type { Configuration, Piece } from '../domaine/types';
import { accuser, commencer, demarrerSession, paireVue, prendreEnMain, toucher } from './session';
import type { Instant, SessionPaire } from './types';

/** L'instant où l'on touche « Commencer » dans les tests : une heure murale et une horloge monotone. */
export const DEBUT: Instant = { murale: 1_700_000_000_000, monotone: 50_000 };

export const MINUTE = 60_000;

export const LEA = 0;
export const PAPI = 1;

/** `millisecondes` après `instant`, sur les deux horloges. */
export function apres(millisecondes: number, instant: Instant = DEBUT): Instant {
  return { murale: instant.murale + millisecondes, monotone: instant.monotone + millisecondes };
}

/** L'exemple des règles : Léa (les blancs) a les tours, Bruno (les noirs) les fous. */
export function demarrer(
  surcharge: Partial<Configuration> = {},
  paires: readonly [Piece, Piece] = ['tour', 'fou'],
): SessionPaire {
  return figer(demarrerSession(configuration(surcharge), aleaDesPaires(...paires)));
}

/** Les deux joueurs ont découvert leur paire : la partie attend « Commencer ». */
export function prete(
  surcharge: Partial<Configuration> = {},
  paires: readonly [Piece, Piece] = ['tour', 'fou'],
): SessionPaire {
  let session = demarrer(surcharge, paires);
  for (let joueur = 0; joueur < 2; joueur++) {
    session = figer(paireVue(figer(prendreEnMain(session))));
  }
  return session;
}

/** On touche « Commencer » à `DEBUT` : Léa a le trait. */
export function commencee(
  surcharge: Partial<Configuration> = {},
  paires: readonly [Piece, Piece] = ['tour', 'fou'],
): SessionPaire {
  return figer(commencer(prete(surcharge, paires), DEBUT));
}

/** Léa joue en 20 secondes et touche sa moitié : c'est à Bruno. */
export function auTourDeBruno(
  surcharge: Partial<Configuration> = {},
  paires: readonly [Piece, Piece] = ['tour', 'fou'],
): SessionPaire {
  return figer(toucher(commencee(surcharge, paires), LEA, apres(20_000)));
}

/**
 * Léa accuse juste les fous à 1 seconde, puis chacun touche sa moitié (à 2 et 3 secondes) : la
 * paire de Bruno est fragile, et Léa a de nouveau le trait, libre de déclarer une prise.
 */
export function fragileAuTourDeLea(surcharge: Partial<Configuration> = {}): SessionPaire {
  let session = figer(accuser(commencee(surcharge), LEA, 'fou', apres(1_000)));
  session = figer(toucher(session, LEA, apres(2_000)));
  return figer(toucher(session, PAPI, apres(3_000)));
}
