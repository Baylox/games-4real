import type { Stockage } from '../../../core/stockage/stockage';
import {
  compliceDemasqueRuineDe,
  estNombreDeManches,
  MANCHES_PAR_DEFAUT,
  validerConfiguration,
} from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration, NombreDeManches } from '../domaine/types';
import { CLE_REGLAGES_COMPLICE } from './cles';
import { FAMILLES_COMPLICE } from './donnees';
import { lireFamillesCochees } from './familles-choisies';

/** Ce que l'appareil retient d'une partie lancée. Les familles de questions ont leur propre clé. */
export interface ReglagesComplice {
  readonly manches: NombreDeManches;
  readonly compliceDemasqueRuine: boolean;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/** Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesComplice {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_COMPLICE, {}, estObjet);
  return {
    manches: estNombreDeManches(brut['manches']) ? brut['manches'] : MANCHES_PAR_DEFAUT,
    compliceDemasqueRuine: brut['compliceDemasqueRuine'] === true,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesComplice = {
    manches: configuration.manches,
    compliceDemasqueRuine: compliceDemasqueRuineDe(configuration),
  };
  stockage.ecrire(CLE_REGLAGES_COMPLICE, reglages);
}

/**
 * La configuration d'une nouvelle partie : les réglages retenus et les joueurs présents.
 * `null` quand ces joueurs ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  prenoms: readonly string[],
): Configuration | null {
  const cochees = lireFamillesCochees(stockage);
  const { manches, compliceDemasqueRuine } = lireReglages(stockage);
  const configuration: Configuration = {
    prenoms,
    manches,
    compliceDemasqueRuine,
    familles: cochees.length > 0 ? cochees : FAMILLES_COMPLICE.map((famille) => famille.id),
  };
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
