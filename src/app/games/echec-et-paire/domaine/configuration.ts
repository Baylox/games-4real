import {
  JOUEURS_MAXIMUM as MAXIMUM_PENDULE,
  JOUEURS_MINIMUM as MINIMUM_PENDULE,
  validerConfiguration as validerLaPendule,
} from '../../la-pendule/domaine/configuration';
import { ErreurJeu as ErreurPendule } from '../../la-pendule/domaine/erreurs';
import { ErreurJeu } from './erreurs';
import type { Configuration, NombreAccusations } from './types';

/** Joueurs présents qu'il faut pour lancer une partie : deux jouent, les autres regardent. */
export const JOUEURS_MINIMUM = MINIMUM_PENDULE;
export const JOUEURS_MAXIMUM = MAXIMUM_PENDULE;

export const ACCUSATIONS_PAR_DEFAUT: readonly NombreAccusations[] = [1, 1];

const estNombreDAccusations = (valeur: unknown): valeur is NombreAccusations =>
  valeur === 1 || valeur === 2;

/** Une accusation chacun, ou deux pour l'un des deux seulement. */
export function estRepartitionDAccusations(
  valeur: unknown,
): valeur is readonly NombreAccusations[] {
  return (
    Array.isArray(valeur) &&
    valeur.length === 2 &&
    valeur.every(estNombreDAccusations) &&
    !(valeur[0] === 2 && valeur[1] === 2)
  );
}

/**
 * Les joueurs, les temps et l'ajout se valident comme à La pendule d’échecs, même sans la pendule :
 * les temps choisis restent prêts pour la partie suivante.
 */
export function validerConfiguration(configuration: Configuration): void {
  const { prenoms, avecPendule, minutes, ajout, accusations } = configuration;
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
  if (!estRepartitionDAccusations(accusations)) {
    throw new ErreurJeu('ACCUSATIONS_INVALIDES');
  }
}

/** Les mêmes joueurs, couleurs échangées : chacun garde son temps et ses accusations. */
export function inverserLesCouleurs(configuration: Configuration): Configuration {
  return {
    ...configuration,
    prenoms: [...configuration.prenoms].reverse(),
    minutes: [...configuration.minutes].reverse(),
    accusations: [...configuration.accusations].reverse(),
  };
}
