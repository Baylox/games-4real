import { ErreurJeu } from './erreurs';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
import type { Configuration, NombreDeManches } from './types';

export { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
export const MANCHES_POSSIBLES = [3, 5] as const satisfies readonly NombreDeManches[];
export const MANCHES_PAR_DEFAUT: NombreDeManches = 3;

export function estNombreDeManches(valeur: unknown): valeur is NombreDeManches {
  return MANCHES_POSSIBLES.includes(valeur as NombreDeManches);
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
  const { prenoms, manches } = configuration;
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
  if (!estNombreDeManches(manches)) {
    throw new ErreurJeu('NOMBRE_DE_MANCHES_INVALIDE');
  }
}
