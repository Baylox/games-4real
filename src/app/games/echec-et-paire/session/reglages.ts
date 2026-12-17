import { memePrenom } from '../../../core/joueurs/joueurs';
import type { Stockage } from '../../../core/stockage/stockage';
import {
  AJOUT_PAR_DEFAUT,
  estAjout,
  estMinutes,
  MINUTES_PAR_DEFAUT,
} from '../../la-pendule/domaine/configuration';
import {
  ACCUSATIONS_PAR_DEFAUT,
  estRepartitionDAccusations,
  validerConfiguration,
} from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { Configuration } from '../domaine/types';
import { CLE_REGLAGES_PAIRE } from './cles';

/**
 * Ce que l'appareil retient d'une partie lancée : les deux joueurs (les blancs, puis les noirs ;
 * aucun sur un appareil neuf), le choix du temps, le temps de chacun, l'ajout et les accusations.
 */
export type ReglagesPaire = Configuration;

/** Sur un appareil neuf, la partie se joue sans limite de temps : la règle d'abord. */
export const AVEC_PENDULE_PAR_DEFAUT = false;

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

const estDuo = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) &&
  valeur.length === 2 &&
  valeur.every((prenom) => typeof prenom === 'string' && prenom.trim() !== '');

const TEMPS_PAR_DEFAUT = [MINUTES_PAR_DEFAUT, MINUTES_PAR_DEFAUT] as const;

/** Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesPaire {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_PAIRE, {}, estObjet);
  const { prenoms, avecPendule, minutes, ajout, accusations } = brut;
  return {
    prenoms: estDuo(prenoms) ? [...prenoms] : [],
    avecPendule: typeof avecPendule === 'boolean' ? avecPendule : AVEC_PENDULE_PAR_DEFAUT,
    minutes:
      Array.isArray(minutes) && minutes.length === 2 && minutes.every(estMinutes)
        ? [...minutes]
        : [...TEMPS_PAR_DEFAUT],
    ajout: estAjout(ajout) ? ajout : AJOUT_PAR_DEFAUT,
    accusations: estRepartitionDAccusations(accusations)
      ? [...accusations]
      : [...ACCUSATIONS_PAR_DEFAUT],
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesPaire = {
    prenoms: [...configuration.prenoms],
    avecPendule: configuration.avecPendule,
    minutes: [...configuration.minutes],
    ajout: configuration.ajout,
    accusations: [...configuration.accusations],
  };
  stockage.ecrire(CLE_REGLAGES_PAIRE, reglages);
}

/**
 * La configuration d'une nouvelle partie parmi les joueurs présents : les deux joueurs retenus, à
 * leurs couleurs, avec leurs temps et leurs accusations, s'ils sont tous deux présents ; sinon les
 * deux premiers présents, à 5 minutes et une accusation chacun. Le choix du temps et l'ajout
 * retenus valent dans les deux cas. `null` quand les joueurs présents ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  presents: readonly string[],
): Configuration | null {
  const reglages = lireReglages(stockage);
  const retenus = reglages.prenoms.map((prenom) =>
    presents.find((present) => memePrenom(present, prenom)),
  );
  const configuration: Configuration =
    retenus.length === 2 && retenus.every((prenom) => prenom !== undefined)
      ? { ...reglages, prenoms: retenus }
      : {
          ...reglages,
          prenoms: presents.slice(0, 2),
          minutes: [...TEMPS_PAR_DEFAUT],
          accusations: [...ACCUSATIONS_PAR_DEFAUT],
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
