import { ErreurJeu } from './erreurs';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
import type { AncienNombreDeManches, Configuration, NombreDeTours } from './types';

export { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
export const TOURS_POSSIBLES = [1, 2] as const satisfies readonly NombreDeTours[];
export const TOURS_PAR_DEFAUT: NombreDeTours = 1;

/** Les 3 ou 5 manches d'avant les tours de table, acceptées seulement pour finir ces parties. */
const ANCIENS_NOMBRES_DE_MANCHES = [3, 5] as const satisfies readonly AncienNombreDeManches[];

export function estNombreDeTours(valeur: unknown): valeur is NombreDeTours {
  return TOURS_POSSIBLES.includes(valeur as NombreDeTours);
}

function estAncienNombreDeManches(valeur: unknown): valeur is AncienNombreDeManches {
  return ANCIENS_NOMBRES_DE_MANCHES.includes(valeur as AncienNombreDeManches);
}

/**
 * Nombre de manches de la partie : autant que de joueurs par tour de table, pour que chacun ouvre
 * autant de manches. Une partie enregistrée avant les tours de table garde ses 3 ou 5 manches.
 */
export function nombreDeManches(configuration: Configuration): number {
  if (configuration.tours !== undefined) {
    return configuration.tours * configuration.prenoms.length;
  }
  return configuration.manches ?? 0;
}

/**
 * La configuration de « Rejouer » : la même, mais une partie d'avant les tours de table repart en
 * 1 tour de table au lieu de ses 3 ou 5 manches.
 */
export function configurationDeRevanche(configuration: Configuration): Configuration {
  if (configuration.tours !== undefined) {
    return configuration;
  }
  const revanche: Configuration = { ...configuration, tours: TOURS_PAR_DEFAUT };
  delete (revanche as { manches?: unknown }).manches;
  return revanche;
}

/** Nombre de papillotes que chacun accroche au bout de la guirlande, à son tour. */
export function papillotesParTour(configuration: Configuration): 1 | 2 {
  return configuration.deuxPapillotes === true ? 2 : 1;
}

/**
 * La guirlande dans l'ordre où le joueur doit la rejouer : du début à la fin, ou de la dernière
 * papillote à la première avec « À rebours ». La guirlande reçue n'est pas modifiée.
 */
export function guirlandeARejouer<T>(configuration: Configuration, guirlande: readonly T[]): T[] {
  return configuration.aRebours === true ? [...guirlande].reverse() : [...guirlande];
}

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration(configuration: Configuration): void {
  const { prenoms, tours, manches } = configuration;
  if (prenoms.length < JOUEURS_MINIMUM) {
    throw new ErreurJeu('PAS_ASSEZ_DE_JOUEURS');
  }
  if (prenoms.length > JOUEURS_MAXIMUM) {
    throw new ErreurJeu('TROP_DE_JOUEURS');
  }
  const normalises = prenoms.map(normaliser);
  if (normalises.some((prenom) => prenom === '')) {
    throw new ErreurJeu('PRENOM_VIDE');
  }
  if (new Set(normalises).size !== normalises.length) {
    throw new ErreurJeu('PRENOM_EN_DOUBLE');
  }
  const toursValides = estNombreDeTours(tours) && manches === undefined;
  const ancienneValide = tours === undefined && estAncienNombreDeManches(manches);
  if (!toursValides && !ancienneValide) {
    throw new ErreurJeu('NOMBRE_DE_TOURS_INVALIDE');
  }
}
