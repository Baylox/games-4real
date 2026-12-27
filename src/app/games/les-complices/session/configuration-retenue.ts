import type { Stockage } from '../../../core/stockage/stockage';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration } from '../domaine/types';
import { alibisFamilleEnregistres } from './alibis-famille';
import { CLE_REGLAGES_COMPLICES } from './cles';

/** Ce que l'appareil retient d'une partie lancée, sans les joueurs. */
export interface ReglagesComplices {
  readonly avecAlibisFamille: boolean;
}

/** Sur un appareil neuf, la partie se joue avec les seuls alibis du jeu. */
export const AVEC_ALIBIS_FAMILLE_PAR_DEFAUT = false;

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

/** Les réglages retenus, chaque valeur illisible ou absente remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesComplices {
  const { avecAlibisFamille } = stockage.lire<Record<string, unknown>>(
    CLE_REGLAGES_COMPLICES,
    {},
    estObjet,
  );
  return {
    avecAlibisFamille:
      typeof avecAlibisFamille === 'boolean' ? avecAlibisFamille : AVEC_ALIBIS_FAMILLE_PAR_DEFAUT,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesComplices = {
    avecAlibisFamille: configuration.avecAlibisFamille === true,
  };
  stockage.ecrire(CLE_REGLAGES_COMPLICES, reglages);
}

/**
 * La configuration d'une nouvelle partie : les joueurs présents, avec le choix retenu pour les
 * alibis de la famille. Comme à l'écran de configuration, ce choix ne compte pas tant que la
 * famille n'a écrit aucun alibi : son premier alibi trouvera l'option décochée.
 * `null` quand ces joueurs ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  prenoms: readonly string[],
): Configuration | null {
  const configuration: Configuration = {
    prenoms,
    avecAlibisFamille:
      lireReglages(stockage).avecAlibisFamille && alibisFamilleEnregistres(stockage).length > 0,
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
