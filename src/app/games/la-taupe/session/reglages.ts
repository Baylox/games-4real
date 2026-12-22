import { memePrenom } from '../../../core/joueurs/joueurs';
import type { Stockage } from '../../../core/stockage/stockage';
import { estMinutes, MINUTES_PAR_DEFAUT, validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { JOUEURS_A_L_ECHIQUIER } from '../domaine/jugement';
import type { Configuration, Minutes } from '../domaine/types';
import { CLE_REGLAGES_TAUPE } from './cles';

/** Ce que l'appareil retient d'une partie lancée. */
export interface ReglagesTaupe {
  /** Les quatre joueurs à l'échiquier, dans l'ordre de jeu ; aucun sur un appareil neuf. */
  readonly places: readonly string[];
  readonly minutes: Minutes;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

const estPlaces = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) &&
  valeur.length === JOUEURS_A_L_ECHIQUIER &&
  valeur.every((prenom) => typeof prenom === 'string' && prenom.trim() !== '');

/** Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesTaupe {
  const { places, minutes } = stockage.lire<Record<string, unknown>>(
    CLE_REGLAGES_TAUPE,
    {},
    estObjet,
  );
  return {
    places: estPlaces(places) ? [...places] : [],
    minutes: estMinutes(minutes) ? minutes : MINUTES_PAR_DEFAUT,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesTaupe = {
    places: configuration.prenoms.slice(0, JOUEURS_A_L_ECHIQUIER),
    minutes: configuration.minutes,
  };
  stockage.ecrire(CLE_REGLAGES_TAUPE, reglages);
}

/**
 * Toute la table : les quatre joueurs retenus à leur place s'ils sont tous présents, sinon les
 * présents dans leur ordre. Les suivants sont jurés.
 */
export function placerLesPresents(
  places: readonly string[],
  presents: readonly string[],
): readonly string[] {
  const assis = places.flatMap(
    (prenom) => presents.find((present) => memePrenom(present, prenom)) ?? [],
  );
  return assis.length === JOUEURS_A_L_ECHIQUIER
    ? [...assis, ...presents.filter((present) => !assis.includes(present))]
    : [...presents];
}

/** La configuration d'une nouvelle partie ; `null` si les présents ne permettent pas le jeu. */
export function configurationRetenue(
  stockage: Stockage,
  presents: readonly string[],
): Configuration | null {
  const { places, minutes } = lireReglages(stockage);
  const configuration: Configuration = { prenoms: placerLesPresents(places, presents), minutes };
  try {
    validerConfiguration(configuration);
    return configuration;
  } catch (erreur) {
    if (erreur instanceof ErreurJeu) {
      return null;
    }
    throw erreur;
  }
}
