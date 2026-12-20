import { configuration, figer } from '../domaine/aides-test';
import { papillotesParTour } from '../domaine/configuration';
import type { Couleur } from '../domaine/couleurs';
import type { Configuration } from '../domaine/types';
import { cEstMoi, continuer, demarrerSession, mancheSuivante, toucher } from './session';
import type { SessionGuirlande } from './types';

export function demarrer(surcharge: Partial<Configuration> = {}): SessionGuirlande {
  return figer(demarrerSession(configuration(surcharge)));
}

/** Le joueur en cours prend le téléphone, puis touche ces papillotes, l'une après l'autre. */
export function jouer(session: SessionGuirlande, ...couleurs: Couleur[]): SessionGuirlande {
  let courante = figer(cEstMoi(session));
  for (const couleur of couleurs) {
    courante = figer(toucher(courante, couleur));
  }
  return courante;
}

/**
 * La manche de l'exemple des règles, avec Alice, Bruno et Chloé : jusqu'à l'erreur d'Alice, qui
 * touche « or » au lieu de « vert ».
 */
export function jusquALErreurDAlice(): SessionGuirlande {
  let session = demarrer();
  session = jouer(session, 'rouge');
  session = jouer(session, 'rouge', 'vert');
  session = jouer(session, 'rouge', 'vert', 'or');
  return jouer(session, 'rouge', 'or');
}

/** Suite de l'exemple : Bruno rejoue tout et ajoute « bleu », Chloé se trompe. Bruno reste seul. */
export function jusquAuBilan(): SessionGuirlande {
  let session = figer(continuer(jusquALErreurDAlice()));
  session = jouer(session, 'rouge', 'vert', 'or', 'bleu');
  session = jouer(session, 'rouge', 'vert', 'bleu');
  return figer(continuer(session));
}

/**
 * Joue la manche en cours : le joueur qui ouvre accroche « rouge » (deux fois avec « Deux
 * papillotes à la fois »), puis chacun se trompe d'emblée,
 * jusqu'au dernier. Rend l'écran du bilan.
 */
export function mancheEclair(session: SessionGuirlande): SessionGuirlande {
  const ouverture = Array.from(
    { length: papillotesParTour(session.configuration) },
    (): Couleur => 'rouge',
  );
  let courante = jouer(session, ...ouverture);
  while (courante.etape.phase !== 'bilan') {
    courante =
      courante.etape.phase === 'erreur' ? figer(continuer(courante)) : jouer(courante, 'vert');
  }
  return courante;
}

/** Toutes les manches, jusqu'à l'écran de fin. */
export function jouerJusquALaFin(session: SessionGuirlande): SessionGuirlande {
  let courante = session;
  while (courante.etape.phase !== 'fin') {
    courante = figer(mancheSuivante(mancheEclair(courante)));
  }
  return courante;
}
