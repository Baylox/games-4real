import type { Stockage } from '../../../core/stockage/stockage';
import {
  estNombreDeManches,
  estSerieDeCibles,
  MANCHES_PAR_DEFAUT,
  SERIE_DE_CIBLES_PAR_DEFAUT,
  validerConfiguration,
} from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration, NombreDeManches, SerieDeCibles } from '../domaine/types';
import { CLE_REGLAGES_CHRONO } from './cles';

/** Ce que l'appareil retient d'une partie lancée. */
export interface ReglagesChrono {
  readonly manches: NombreDeManches;
  readonly cibles: SerieDeCibles;
  readonly sansDepasser: boolean;
  readonly sansRepere: boolean;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/** Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesChrono {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_CHRONO, {}, estObjet);
  return {
    manches: estNombreDeManches(brut['manches']) ? brut['manches'] : MANCHES_PAR_DEFAUT,
    cibles: estSerieDeCibles(brut['cibles']) ? brut['cibles'] : SERIE_DE_CIBLES_PAR_DEFAUT,
    sansDepasser: brut['sansDepasser'] === true,
    sansRepere: brut['sansRepere'] === true,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesChrono = {
    manches: configuration.manches,
    cibles: configuration.cibles ?? SERIE_DE_CIBLES_PAR_DEFAUT,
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
