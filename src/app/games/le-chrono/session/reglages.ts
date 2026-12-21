import type { Stockage } from '../../../core/stockage/stockage';
import {
  estNombreDeManches,
  MANCHES_PAR_DEFAUT,
  validerConfiguration,
} from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration, NombreDeManches } from '../domaine/types';
import { CLE_REGLAGES_CHRONO } from './cles';

/** Ce que l'appareil retient d'une partie lancée. */
export interface ReglagesChrono {
  readonly manches: NombreDeManches;
  readonly sansDepasser: boolean;
  readonly sansRepere: boolean;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/**
 * Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. L'ancien choix
 * des cibles, retiré, est oublié : la partie suivante joue 10, 15, 20 secondes.
 */
export function lireReglages(stockage: Stockage): ReglagesChrono {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_CHRONO, {}, estObjet);
  return {
    manches: estNombreDeManches(brut['manches']) ? brut['manches'] : MANCHES_PAR_DEFAUT,
    sansDepasser: brut['sansDepasser'] === true,
    sansRepere: brut['sansRepere'] === true,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesChrono = {
    manches: configuration.manches,
    sansDepasser: configuration.sansDepasser ?? false,
    sansRepere: configuration.sansRepere ?? false,
  };
  stockage.ecrire(CLE_REGLAGES_CHRONO, reglages);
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
