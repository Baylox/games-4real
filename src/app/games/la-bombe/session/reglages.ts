import type { Stockage } from '../../../core/stockage/stockage';
import {
  demiTourDe,
  derniereMancheExplosiveDe,
  estNombreDeManches,
  MANCHES_PAR_DEFAUT,
  mecheDe,
  validerConfiguration,
} from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { estMeche, MECHE_PAR_DEFAUT } from '../domaine/meche';
import type { Configuration, Meche, NombreDeManches } from '../domaine/types';
import { CLE_REGLAGES_BOMBE } from './cles';
import { FAMILLES_BOMBE } from './donnees';
import { fixerLesFamilles, lireFamillesCochees } from './familles-choisies';

/** Ce que l'appareil retient d'une partie lancée. Les familles de thèmes ont leur propre clé. */
export interface ReglagesBombe {
  readonly manches: NombreDeManches;
  readonly meche: Meche;
  readonly derniereMancheExplosive: boolean;
  readonly demiTour: boolean;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/** Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesBombe {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_BOMBE, {}, estObjet);
  return {
    manches: estNombreDeManches(brut['manches']) ? brut['manches'] : MANCHES_PAR_DEFAUT,
    meche: estMeche(brut['meche']) ? brut['meche'] : MECHE_PAR_DEFAUT,
    derniereMancheExplosive: brut['derniereMancheExplosive'] === true,
    demiTour: brut['demiTour'] === true,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  fixerLesFamilles(stockage);
  const reglages: ReglagesBombe = {
    manches: configuration.manches,
    meche: mecheDe(configuration),
    derniereMancheExplosive: derniereMancheExplosiveDe(configuration),
    demiTour: demiTourDe(configuration),
  };
  stockage.ecrire(CLE_REGLAGES_BOMBE, reglages);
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
  const { manches, meche, derniereMancheExplosive, demiTour } = lireReglages(stockage);
  const configuration: Configuration = {
    prenoms,
    manches,
    meche,
    derniereMancheExplosive,
    demiTour,
    familles: cochees.length > 0 ? cochees : FAMILLES_BOMBE.map((famille) => famille.id),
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
