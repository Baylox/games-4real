import { memePrenom } from '../../../core/joueurs/joueurs';
import type { Stockage } from '../../../core/stockage/stockage';
import {
  AJOUT_PAR_DEFAUT,
  estAjout,
  estMinutes,
  MINUTES_PAR_DEFAUT,
  validerConfiguration,
} from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration } from '../domaine/types';
import { CLE_REGLAGES_PENDULE } from './cles';

/**
 * Ce que l'appareil retient d'une partie lancée : les deux joueurs (les blancs, puis les noirs ;
 * aucun sur un appareil neuf), le temps de chacun, l'ajout et l'option « Armageddon ».
 */
export type ReglagesPendule = Required<Configuration>;

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

const estDuo = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) &&
  valeur.length === 2 &&
  valeur.every((prenom) => typeof prenom === 'string' && prenom.trim() !== '');

const TEMPS_PAR_DEFAUT = [MINUTES_PAR_DEFAUT, MINUTES_PAR_DEFAUT] as const;

/** Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesPendule {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_PENDULE, {}, estObjet);
  const { prenoms, minutes, ajout, armageddon } = brut;
  return {
    prenoms: estDuo(prenoms) ? [...prenoms] : [],
    minutes:
      Array.isArray(minutes) && minutes.length === 2 && minutes.every(estMinutes)
        ? [...minutes]
        : [...TEMPS_PAR_DEFAUT],
    ajout: estAjout(ajout) ? ajout : AJOUT_PAR_DEFAUT,
    armageddon: armageddon === true,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesPendule = {
    prenoms: [...configuration.prenoms],
    minutes: [...configuration.minutes],
    ajout: configuration.ajout,
    armageddon: configuration.armageddon === true,
  };
  stockage.ecrire(CLE_REGLAGES_PENDULE, reglages);
}

/**
 * La configuration d'une nouvelle partie parmi les joueurs présents : les deux joueurs retenus, à
 * leurs couleurs et avec leurs temps, s'ils sont tous deux présents ; sinon les deux premiers
 * présents, à 5 minutes chacun. L'ajout et l'option « Armageddon » retenus valent dans les deux cas. `null` quand les joueurs
 * présents ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  presents: readonly string[],
): Configuration | null {
  const reglages = lireReglages(stockage);
  const { ajout, armageddon } = reglages;
  const retenus = reglages.prenoms.map((prenom) =>
    presents.find((present) => memePrenom(present, prenom)),
  );
  const configuration: Configuration =
    retenus.length === 2 && retenus.every((prenom) => prenom !== undefined)
      ? { prenoms: retenus, minutes: reglages.minutes, ajout, armageddon }
      : { prenoms: presents.slice(0, 2), minutes: [...TEMPS_PAR_DEFAUT], ajout, armageddon };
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
