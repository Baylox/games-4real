import { memePrenom } from '../../../core/joueurs/joueurs';
import type { Stockage } from '../../../core/stockage/stockage';
import {
  AJOUT_PAR_DEFAUT,
  estAjout,
  estMinutes,
  MINUTES_PAR_DEFAUT,
} from '../../la-pendule/domaine/configuration';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration } from '../domaine/types';
import { CLE_REGLAGES_ECHECS_AU_DE } from './cles';

/**
 * Ce que l'appareil retient d'une partie lancée : les deux joueurs (les blancs, puis les noirs ;
 * aucun sur un appareil neuf), le choix du temps, le temps de chacun et l'ajout. Les réglages
 * enregistrés avant la pendule ne gardaient que les joueurs : ils se relisent sans elle.
 */
export type ReglagesEchecsAuDe = Required<Configuration>;

/** Sur un appareil neuf, la partie se joue sans limite de temps, comme avant l'option. */
export const AVEC_PENDULE_PAR_DEFAUT = false;

const TEMPS_PAR_DEFAUT = [MINUTES_PAR_DEFAUT, MINUTES_PAR_DEFAUT] as const;

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

const estDuo = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) &&
  valeur.length === 2 &&
  valeur.every((prenom) => typeof prenom === 'string' && prenom.trim() !== '');

/** Les réglages retenus, chaque valeur illisible ou absente remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesEchecsAuDe {
  const { prenoms, avecPendule, minutes, ajout } = stockage.lire<Record<string, unknown>>(
    CLE_REGLAGES_ECHECS_AU_DE,
    {},
    estObjet,
  );
  return {
    prenoms: estDuo(prenoms) ? [...prenoms] : [],
    avecPendule: typeof avecPendule === 'boolean' ? avecPendule : AVEC_PENDULE_PAR_DEFAUT,
    minutes:
      Array.isArray(minutes) && minutes.length === 2 && minutes.every(estMinutes)
        ? [...minutes]
        : [...TEMPS_PAR_DEFAUT],
    ajout: estAjout(ajout) ? ajout : AJOUT_PAR_DEFAUT,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesEchecsAuDe = {
    prenoms: [...configuration.prenoms],
    avecPendule: configuration.avecPendule === true,
    minutes: [...(configuration.minutes ?? TEMPS_PAR_DEFAUT)],
    ajout: configuration.ajout ?? AJOUT_PAR_DEFAUT,
  };
  stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, reglages);
}

/**
 * La configuration d'une nouvelle partie parmi les joueurs présents : les deux joueurs retenus, à
 * leurs couleurs et avec leurs temps, s'ils sont tous deux présents ; sinon les deux premiers
 * présents, à 5 minutes chacun. Le choix du temps et l'ajout retenus valent dans les deux cas.
 * `null` quand les joueurs présents ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  presents: readonly string[],
): ReglagesEchecsAuDe | null {
  const reglages = lireReglages(stockage);
  const retenus = reglages.prenoms.map((prenom) =>
    presents.find((present) => memePrenom(present, prenom)),
  );
  const configuration: ReglagesEchecsAuDe =
    retenus.length === 2 && retenus.every((prenom) => prenom !== undefined)
      ? { ...reglages, prenoms: retenus }
      : { ...reglages, prenoms: presents.slice(0, 2), minutes: [...TEMPS_PAR_DEFAUT] };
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
