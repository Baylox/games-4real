import { memePrenom } from '../../../core/joueurs/joueurs';
import type { Stockage } from '../../../core/stockage/stockage';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration } from '../domaine/types';
import { CLE_REGLAGES_ECHECS_AU_DE } from './cles';

/** Ce que l'appareil retient d'une partie lancée : les deux joueurs, les blancs puis les noirs. */
export type ReglagesEchecsAuDe = Configuration;

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

const estDuo = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) &&
  valeur.length === 2 &&
  valeur.every((prenom) => typeof prenom === 'string' && prenom.trim() !== '');

/** Les réglages retenus ; aucun joueur sur un appareil neuf ou si la valeur est illisible. */
export function lireReglages(stockage: Stockage): ReglagesEchecsAuDe {
  const { prenoms } = stockage.lire<Record<string, unknown>>(
    CLE_REGLAGES_ECHECS_AU_DE,
    {},
    estObjet,
  );
  return { prenoms: estDuo(prenoms) ? [...prenoms] : [] };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesEchecsAuDe = { prenoms: [...configuration.prenoms] };
  stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, reglages);
}

/**
 * La configuration d'une nouvelle partie parmi les joueurs présents : les deux joueurs retenus, à
 * leurs couleurs, s'ils sont tous deux présents ; sinon les deux premiers présents. `null` quand
 * les joueurs présents ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  presents: readonly string[],
): Configuration | null {
  const retenus = lireReglages(stockage).prenoms.map((prenom) =>
    presents.find((present) => memePrenom(present, prenom)),
  );
  const configuration: Configuration = {
    prenoms:
      retenus.length === 2 && retenus.every((prenom) => prenom !== undefined)
        ? retenus
        : presents.slice(0, 2),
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
