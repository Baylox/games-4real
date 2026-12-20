import { ErreurJeu } from './erreurs';
import { estMeche, MECHE_PAR_DEFAUT } from './meche';
import type { Configuration, Meche, NombreDeManches } from './types';

export const JOUEURS_MINIMUM = 3;
export const JOUEURS_MAXIMUM = 12;

export const MANCHES_POSSIBLES = [3, 5, 10] as const satisfies readonly NombreDeManches[];
export const MANCHES_PAR_DEFAUT: NombreDeManches = 5;

export function estNombreDeManches(valeur: unknown): valeur is NombreDeManches {
  return MANCHES_POSSIBLES.includes(valeur as NombreDeManches);
}

/** La mèche que la partie tire, la normale si la configuration n'en dit rien. */
export function mecheDe(configuration: Configuration): Meche {
  return configuration.meche ?? MECHE_PAR_DEFAUT;
}

/** Vrai seulement si la configuration coche « Dernière manche explosive ». */
export function derniereMancheExplosiveDe(configuration: Configuration): boolean {
  return configuration.derniereMancheExplosive ?? false;
}

/** Vrai seulement si la configuration coche « Demi-tour ». */
export function demiTourDe(configuration: Configuration): boolean {
  return configuration.demiTour ?? false;
}

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration(configuration: Configuration): void {
  const { prenoms, manches, meche, familles, derniereMancheExplosive, demiTour } = configuration;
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
  if (meche !== undefined && !estMeche(meche)) {
    throw new ErreurJeu('MECHE_INVALIDE');
  }
  if (familles !== undefined && familles.length === 0) {
    throw new ErreurJeu('AUCUNE_FAMILLE');
  }
  if (derniereMancheExplosive !== undefined && typeof derniereMancheExplosive !== 'boolean') {
    throw new ErreurJeu('DERNIERE_MANCHE_INVALIDE');
  }
  if (demiTour !== undefined && typeof demiTour !== 'boolean') {
    throw new ErreurJeu('DEMI_TOUR_INVALIDE');
  }
}
