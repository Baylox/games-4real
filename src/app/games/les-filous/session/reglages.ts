import type { Stockage } from '../../../core/stockage/stockage';
import { OBJECTIF_PAR_DEFAUT, estObjectif, validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration, Objectif } from '../domaine/types';
import { CLE_REGLAGES_FILOUS } from './cles';

/** Ce que l'appareil retient d'une partie lancée, sans les joueurs. */
export interface ReglagesFilous {
  readonly objectif: Objectif;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/** Les réglages retenus, une valeur illisible étant remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesFilous {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_FILOUS, {}, estObjet);
  const objectif = brut['objectif'];
  return { objectif: estObjectif(objectif) ? objectif : OBJECTIF_PAR_DEFAUT };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesFilous = { objectif: configuration.objectif };
  stockage.ecrire(CLE_REGLAGES_FILOUS, reglages);
}

/**
 * La configuration d'une nouvelle partie : les réglages retenus et les joueurs présents.
 * `null` quand ces joueurs ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  prenoms: readonly string[],
): Configuration | null {
  const configuration: Configuration = { prenoms, ...lireReglages(stockage) };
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
