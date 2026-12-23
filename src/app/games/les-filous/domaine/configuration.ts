import { ErreurJeu } from './erreurs';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
import type { Configuration, Objectif } from './types';

export { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';

export const OBJECTIFS_POSSIBLES = [7, 10] as const satisfies readonly Objectif[];
export const OBJECTIF_PAR_DEFAUT: Objectif = 7;

export function estObjectif(valeur: unknown): valeur is Objectif {
  return OBJECTIFS_POSSIBLES.includes(valeur as Objectif);
}

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration({ prenoms, objectif }: Configuration): void {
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
    throw new ErreurJeu('PRENOM_EN_DOUBLE');
  }
  if (!estObjectif(objectif)) {
    throw new ErreurJeu('OBJECTIF_INVALIDE');
  }
}
