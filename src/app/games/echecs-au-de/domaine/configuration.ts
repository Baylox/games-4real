import { ErreurJeu } from './erreurs';
import type { Configuration } from './types';

/** Joueurs présents qu'il faut pour lancer une partie : deux jouent, les autres regardent. */
export const JOUEURS_MINIMUM = 2;
export const JOUEURS_MAXIMUM = 12;

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration({ prenoms }: Configuration): void {
  if (prenoms.length !== 2) {
    throw new ErreurJeu('DEUX_JOUEURS_ATTENDUS');
  }
  const [blancs, noirs] = prenoms.map(normaliser);
  if (blancs === '' || noirs === '') {
    throw new ErreurJeu('PRENOM_VIDE');
  }
  if (blancs === noirs) {
    throw new ErreurJeu('MEME_JOUEUR');
  }
}

/** Les mêmes joueurs, couleurs échangées. */
export function inverserLesCouleurs(configuration: Configuration): Configuration {
  return { ...configuration, prenoms: [...configuration.prenoms].reverse() };
}
