import { configuration, figer, horlogeFigee, mulberry32, THEMES } from '../domaine/aides-test';
import type { Alea, Configuration } from '../domaine/types';
import { actualiser, allumerLaMeche, demarrerSession, mancheSuivante } from './session';
import type { EtapeDe, SessionBombe } from './types';

/** Heure du lancement de la partie dans les tests. */
export const DEBUT = 1_700_000_000_000;

/** Bien plus que le délai anti double toucher : le geste suivant est toujours accepté. */
export const PLUS_TARD = 5_000;

export function demarrer(
  surcharge: Partial<Configuration> = {},
  alea: Alea = mulberry32(1),
  themesJoues: readonly string[] = [],
): SessionBombe {
  return figer(
    demarrerSession(configuration(surcharge), THEMES, themesJoues, alea, horlogeFigee(DEBUT)),
  );
}

/** Mèche allumée `PLUS_TARD` après le dernier geste de la session. */
export function allumer(session: SessionBombe, alea: Alea = mulberry32(2)): SessionBombe {
  return figer(allumerLaMeche(session, alea, horlogeFigee(session.dernierGeste + PLUS_TARD)));
}

export function heureExplosion(session: SessionBombe): number {
  return (session.etape as EtapeDe<'meche'>).heureExplosion;
}

/** Laisse la mèche brûler jusqu'au bout : la bombe explose dans les mains du joueur en cours. */
export function exploser(session: SessionBombe): SessionBombe {
  return figer(actualiser(session, horlogeFigee(heureExplosion(session))));
}

/** Depuis l'écran de l'explosion, bien après le délai anti double toucher. */
export function suivante(session: SessionBombe, alea: Alea = mulberry32(3)): SessionBombe {
  return figer(
    mancheSuivante(session, THEMES, alea, horlogeFigee(session.dernierGeste + PLUS_TARD)),
  );
}

/** Joue toutes les manches sans jamais passer le téléphone, jusqu'à l'écran de fin. */
export function jouerJusquALaFin(session: SessionBombe, alea: Alea = mulberry32(4)): SessionBombe {
  let courante = session;
  while (courante.etape.phase !== 'fin') {
    courante = suivante(exploser(allumer(courante, alea)), alea);
  }
  return courante;
}
