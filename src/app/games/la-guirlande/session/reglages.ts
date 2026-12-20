import type { Stockage } from '../../../core/stockage/stockage';
import {
  estNombreDeManches,
  MANCHES_PAR_DEFAUT,
  validerConfiguration,
} from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration, NombreDeManches } from '../domaine/types';
import { CLE_REGLAGES_GUIRLANDE } from './cles';

/** Ce que l'appareil retient d'une partie lancée. */
export interface ReglagesGuirlande {
  readonly manches: NombreDeManches;
  readonly deuxPapillotes: boolean;
  readonly aRebours: boolean;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/** Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesGuirlande {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_GUIRLANDE, {}, estObjet);
  const manches = brut['manches'];
  const deuxPapillotes = brut['deuxPapillotes'];
  const aRebours = brut['aRebours'];
  return {
    manches: estNombreDeManches(manches) ? manches : MANCHES_PAR_DEFAUT,
    deuxPapillotes: typeof deuxPapillotes === 'boolean' ? deuxPapillotes : false,
    aRebours: typeof aRebours === 'boolean' ? aRebours : false,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesGuirlande = {
    manches: configuration.manches,
    deuxPapillotes: configuration.deuxPapillotes === true,
    aRebours: configuration.aRebours === true,
  };
  stockage.ecrire(CLE_REGLAGES_GUIRLANDE, reglages);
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
