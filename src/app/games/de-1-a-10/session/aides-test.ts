import { configuration, figer, mulberry32, THEMES } from '../domaine/aides-test';
import { ordreJuste } from '../domaine/rangement';
import type { Alea, Configuration } from '../domaine/types';
import {
  demarrerSession,
  descendreJoueur,
  joueurSuivant,
  mancheSuivante,
  monterJoueur,
  passerAuRangement,
  validerLOrdre,
  voirNumero,
} from './session';
import type { EtapeDe, SessionDe1A10 } from './types';

export function demarrer(
  surcharge: Partial<Configuration> = {},
  alea: Alea = mulberry32(1),
  themesJoues: readonly string[] = [],
): SessionDe1A10 {
  return figer(demarrerSession(configuration(surcharge), THEMES, themesJoues, alea));
}

/** Le joueur en cours lit son numéro, puis passe le téléphone. */
export function lireEtPasser(session: SessionDe1A10): SessionDe1A10 {
  return figer(joueurSuivant(figer(voirNumero(session))));
}

/** Toute la table a lu son numéro : c'est le moment de parler. */
export function toutLeMondeALu(session: SessionDe1A10 = demarrer()): SessionDe1A10 {
  let courante = session;
  while (courante.etape.phase === 'lecture') {
    courante = lireEtPasser(courante);
  }
  return courante;
}

export function auRangement(session: SessionDe1A10 = demarrer()): SessionDe1A10 {
  return figer(passerAuRangement(toutLeMondeALu(session)));
}

export function ordreEnCours(session: SessionDe1A10): readonly number[] {
  return (session.etape as EtapeDe<'rangement'>).ordre;
}

/** Amène les joueurs dans l'ordre voulu, uniquement à coups de « monter » et « descendre ». */
export function ranger(session: SessionDe1A10, voulu: readonly number[]): SessionDe1A10 {
  let courante = session;
  voulu.forEach((joueur, place) => {
    let actuelle = ordreEnCours(courante).indexOf(joueur);
    for (; actuelle > place; actuelle--) {
      courante = figer(monterJoueur(courante, actuelle));
    }
    for (; actuelle < place; actuelle++) {
      courante = figer(descendreJoueur(courante, actuelle));
    }
  });
  return courante;
}

/** Un ordre où personne n'est à sa place : l'ordre juste, décalé d'un cran. */
export function ordreToutFaux(session: SessionDe1A10): number[] {
  const juste = ordreJuste(session.numeros);
  return [...juste.slice(1), juste[0]];
}

/** Le capitaine range les joueurs (dans l'ordre juste, sauf mention contraire) et valide. */
export function reveler(
  session: SessionDe1A10 = auRangement(),
  ordre: readonly number[] = ordreJuste(session.numeros),
): SessionDe1A10 {
  return figer(validerLOrdre(ranger(session, ordre)));
}

export function suivante(session: SessionDe1A10, alea: Alea = mulberry32(3)): SessionDe1A10 {
  return figer(mancheSuivante(session, THEMES, alea));
}

/** Joue toutes les manches, toujours rangées dans l'ordre juste, jusqu'à l'écran de fin. */
export function jouerJusquALaFin(
  session: SessionDe1A10 = demarrer(),
  alea: Alea = mulberry32(4),
): SessionDe1A10 {
  let courante = session;
  while (courante.etape.phase !== 'fin') {
    courante = suivante(reveler(auRangement(courante)), alea);
  }
  return courante;
}
