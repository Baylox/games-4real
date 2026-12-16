import { configuration, figer } from '../domaine/aides-test';
import type { Configuration } from '../domaine/types';
import { arreter, cEstMoi, demarrerSession, mancheSuivante, partir } from './session';
import type { SessionChrono } from './types';

/** Heure de départ des essais dans les tests, en millisecondes d'une horloge quelconque. */
export const DEPART = 50_000;

export function demarrer(surcharge: Partial<Configuration> = {}): SessionChrono {
  return figer(demarrerSession(configuration(surcharge)));
}

/** Le joueur en cours prend le téléphone, touche « Partir », puis « Stop » `duree` ms plus tard. */
export function essayer(session: SessionChrono, duree: number): SessionChrono {
  const lance = figer(partir(figer(cEstMoi(session)), DEPART));
  return figer(arreter(lance, DEPART + duree));
}

/** Chaque joueur de la tablée, l'un après l'autre, avec ces durées en millisecondes. */
export function jouerLaManche(session: SessionChrono, ...durees: number[]): SessionChrono {
  return durees.reduce(essayer, session);
}

/** La manche de l'exemple des règles : Alice 9,62 s, Bruno 10,41 s, Chloé 10,08 s. */
export function mancheDeLExemple(): SessionChrono {
  return jouerLaManche(demarrer(), 9_620, 10_410, 10_080);
}

/** Toutes les manches restantes, chacun loin de la cible, dans l'ordre de la tablée, jusqu'à la fin. */
export function jouerJusquALaFin(session: SessionChrono): SessionChrono {
  let courante = session;
  while (courante.etape.phase !== 'fin') {
    if (courante.etape.phase === 'revelation') {
      courante = figer(mancheSuivante(courante));
      continue;
    }
    courante = essayer(courante, 1_000 * (courante.joueur + 1));
  }
  return courante;
}
