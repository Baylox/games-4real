import { ErreurJeu } from './erreurs';
import type { Configuration, NombreDeManches } from './types';

export const JOUEURS_MINIMUM = 4;
export const JOUEURS_MAXIMUM = 10;
export const MANCHES_POSSIBLES = [3, 5] as const satisfies readonly NombreDeManches[];
export const MANCHES_PAR_DEFAUT: NombreDeManches = 3;

export function estNombreDeManches(valeur: unknown): valeur is NombreDeManches {
  return MANCHES_POSSIBLES.includes(valeur as NombreDeManches);
}

/** Vrai seulement si la configuration coche « Complice démasqué, complice ruiné ». */
export function compliceDemasqueRuineDe(configuration: Configuration): boolean {
  return configuration.compliceDemasqueRuine ?? false;
}

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration(configuration: Configuration): void {
  const { prenoms, manches, familles, compliceDemasqueRuine } = configuration;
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
  if (compliceDemasqueRuine !== undefined && typeof compliceDemasqueRuine !== 'boolean') {
    throw new ErreurJeu('COMPLICE_RUINE_INVALIDE');
  }
}
