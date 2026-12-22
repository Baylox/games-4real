import { ErreurJeu } from './erreurs';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
import type { Alea, Configuration, Minutes } from './types';

export { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
export const MINUTES_POSSIBLES = [5, 10, 15] as const satisfies readonly Minutes[];
export const MINUTES_PAR_DEFAUT: Minutes = 10;

export function estMinutes(valeur: unknown): valeur is Minutes {
  return MINUTES_POSSIBLES.includes(valeur as Minutes);
}

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration({ prenoms, minutes }: Configuration): void {
  if (prenoms.length < JOUEURS_MINIMUM) {
    throw new ErreurJeu('PAS_ASSEZ_DE_JOUEURS');
  }
  if (prenoms.length > JOUEURS_MAXIMUM) {
    throw new ErreurJeu('TROP_DE_JOUEURS');
  }
  const normalises = prenoms.map(normaliser);
  if (normalises.includes('')) {
    throw new ErreurJeu('PRENOM_VIDE');
  }
  if (new Set(normalises).size !== normalises.length) {
    throw new ErreurJeu('MEME_JOUEUR');
  }
  if (!estMinutes(minutes)) {
    throw new ErreurJeu('TEMPS_INVALIDE');
  }
}

/** Assoit `prenom` à la place `place` ; celui qui l'occupait prend la sienne. */
export function echangerLesPlaces(
  prenoms: readonly string[],
  place: number,
  prenom: string,
): string[] {
  const places = [...prenoms];
  const ancienne = places.indexOf(prenom);
  if (ancienne !== -1) {
    [places[place], places[ancienne]] = [places[ancienne], places[place]];
  }
  return places;
}

/** Toute la table mélangée : les camps, l'ordre de jeu et les jurés. */
export function tirerLesPlaces(prenoms: readonly string[], alea: Alea): string[] {
  const places = [...prenoms];
  for (let reste = places.length - 1; reste > 0; reste -= 1) {
    const tiree = Math.floor(alea() * (reste + 1));
    [places[reste], places[tiree]] = [places[tiree], places[reste]];
  }
  return places;
}
