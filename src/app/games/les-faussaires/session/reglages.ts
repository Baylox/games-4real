import type { Stockage } from '../../../core/stockage/stockage';
import {
  discussionParDefaut,
  estDureeDeDiscussion,
  validerConfiguration,
} from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration, DureeDeDiscussion } from '../domaine/types';
import { CLE_REGLAGES_FAUSSAIRES } from './cles';

/** Ce que l'appareil retient d'une partie lancée, sans les joueurs. */
export interface ReglagesFaussaires {
  readonly discussion: DureeDeDiscussion;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/** Les réglages retenus, une valeur illisible étant remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage, nombreJoueurs: number): ReglagesFaussaires {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_FAUSSAIRES, {}, estObjet);
  const discussion = brut['discussion'];
  return {
    discussion: estDureeDeDiscussion(discussion) ? discussion : discussionParDefaut(nombreJoueurs),
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesFaussaires = { discussion: configuration.discussion };
  stockage.ecrire(CLE_REGLAGES_FAUSSAIRES, reglages);
}

/**
 * La configuration d'une nouvelle partie : les réglages retenus et les joueurs présents.
 * `null` quand ces joueurs ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  prenoms: readonly string[],
): Configuration | null {
  const configuration: Configuration = { prenoms, ...lireReglages(stockage, prenoms.length) };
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
