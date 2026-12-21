import type { Stockage } from '../../../core/stockage/stockage';
import { estNombreDeTours, TOURS_PAR_DEFAUT, validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration, NombreDeTours } from '../domaine/types';
import { CLE_REGLAGES_GUIRLANDE } from './cles';

/** Ce que l'appareil retient d'une partie lancée. */
export interface ReglagesGuirlande {
  readonly tours: NombreDeTours;
  /** « Deux ampoules à la fois », sous son nom enregistré (voir `Configuration`). */
  readonly deuxPapillotes: boolean;
  readonly aRebours: boolean;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/**
 * Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. Des réglages
 * retenus avant les tours de table (`manches`, 3 ou 5) donnent 1 tour.
 */
export function lireReglages(stockage: Stockage): ReglagesGuirlande {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_GUIRLANDE, {}, estObjet);
  const tours = brut['tours'];
  const deuxPapillotes = brut['deuxPapillotes'];
  const aRebours = brut['aRebours'];
  return {
    tours: estNombreDeTours(tours) ? tours : TOURS_PAR_DEFAUT,
    deuxPapillotes: typeof deuxPapillotes === 'boolean' ? deuxPapillotes : false,
    aRebours: typeof aRebours === 'boolean' ? aRebours : false,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesGuirlande = {
    tours: configuration.tours ?? TOURS_PAR_DEFAUT,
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
