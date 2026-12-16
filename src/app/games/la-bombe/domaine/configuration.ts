import { ErreurJeu } from './erreurs';
import type { Configuration, NombreDeManches } from './types';

export const JOUEURS_MINIMUM = 3;
export const JOUEURS_MAXIMUM = 12;

export const MANCHES_POSSIBLES = [3, 5, 10] as const satisfies readonly NombreDeManches[];
export const MANCHES_PAR_DEFAUT: NombreDeManches = 5;

export function estNombreDeManches(valeur: unknown): valeur is NombreDeManches {
  return MANCHES_POSSIBLES.includes(valeur as NombreDeManches);
}

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration(configuration: Configuration): void {
  const { prenoms, manches, familles } = configuration;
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
  if (familles !== undefined && familles.length === 0) {
    throw new ErreurJeu('AUCUNE_FAMILLE');
  }
}
