import {
  JOUEURS_MAXIMUM as MAXIMUM_PENDULE,
  JOUEURS_MINIMUM as MINIMUM_PENDULE,
  validerConfiguration as validerLaPendule,
} from '../../la-pendule/domaine/configuration';
import { ErreurJeu as ErreurPendule } from '../../la-pendule/domaine/erreurs';
import { ErreurJeu } from './erreurs';
import type { Configuration } from './types';

/** Joueurs présents qu'il faut pour lancer une partie : deux jouent, les autres regardent. */
export const JOUEURS_MINIMUM = MINIMUM_PENDULE;
export const JOUEURS_MAXIMUM = MAXIMUM_PENDULE;

/**
 * Les joueurs, les temps et l'ajout se valident comme à La pendule d’échecs, même sans la pendule :
 * les temps choisis restent prêts pour la partie suivante.
 */
export function validerConfiguration(configuration: Configuration): void {
  const { prenoms, avecPendule, minutes, ajout } = configuration;
  try {
    validerLaPendule({ prenoms, minutes, ajout });
  } catch (erreur) {
    if (erreur instanceof ErreurPendule) {
      throw new ErreurJeu(erreur.code);
    }
    throw erreur;
  }
  if (typeof avecPendule !== 'boolean') {
    throw new ErreurJeu('TEMPS_INVALIDE');
  }
  const { toucheEnSilence } = configuration;
  if (toucheEnSilence !== undefined && typeof toucheEnSilence !== 'boolean') {
    throw new ErreurJeu('SILENCE_INVALIDE');
  }
}

/** Les mêmes joueurs, couleurs échangées : chacun garde son temps, et les options restent. */
export function inverserLesCouleurs(configuration: Configuration): Configuration {
  return {
    prenoms: [...configuration.prenoms].reverse(),
    avecPendule: configuration.avecPendule,
    minutes: [...configuration.minutes].reverse(),
    ajout: configuration.ajout,
    ...(configuration.toucheEnSilence === undefined
      ? {}
      : { toucheEnSilence: configuration.toucheEnSilence }),
  };
}
