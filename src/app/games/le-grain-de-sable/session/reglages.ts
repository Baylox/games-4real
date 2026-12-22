import type { Stockage } from '../../../core/stockage/stockage';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration } from '../domaine/types';

/**
 * La configuration d'une nouvelle partie. Le jeu n'a aucun réglage à retenir sur l'appareil : elle
 * ne dépend que des joueurs présents. `null` quand ils ne permettent pas le jeu.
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
