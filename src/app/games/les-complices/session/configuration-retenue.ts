import type { Stockage } from '../../../core/stockage/stockage';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration } from '../domaine/types';

/**
 * La configuration d'une nouvelle partie : les joueurs présents, car ce jeu n'a pas de réglage.
 * `null` quand ces joueurs ne permettent pas le jeu.
 */
export function configurationRetenue(
  _stockage: Stockage,
  prenoms: readonly string[],
): Configuration | null {
  const configuration: Configuration = { prenoms };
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
