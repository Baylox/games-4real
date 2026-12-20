import { ErreurJeu } from './erreurs';
import type { Ajout, Configuration, Minutes } from './types';

export { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
export const MINUTES_POSSIBLES = [1, 3, 5, 10, 15, 30] as const satisfies readonly Minutes[];
export const MINUTES_PAR_DEFAUT: Minutes = 5;
export const AJOUTS_POSSIBLES = [0, 2, 5] as const satisfies readonly Ajout[];
export const AJOUT_PAR_DEFAUT: Ajout = 0;

export function estMinutes(valeur: unknown): valeur is Minutes {
  return MINUTES_POSSIBLES.includes(valeur as Minutes);
}

export function estAjout(valeur: unknown): valeur is Ajout {
  return AJOUTS_POSSIBLES.includes(valeur as Ajout);
}

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration(configuration: Configuration): void {
  const { prenoms, minutes, ajout } = configuration;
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
  if (minutes.length !== 2 || !minutes.every(estMinutes)) {
    throw new ErreurJeu('TEMPS_INVALIDE');
  }
  if (!estAjout(ajout)) {
    throw new ErreurJeu('AJOUT_INVALIDE');
  }
}

/** Les mêmes joueurs, couleurs échangées : chacun garde son temps. */
export function inverserLesCouleurs(configuration: Configuration): Configuration {
  return {
    ...configuration,
    prenoms: [...configuration.prenoms].reverse(),
    minutes: [...configuration.minutes].reverse(),
  };
}

/**
 * La configuration de la « Revanche » : les mêmes joueurs, couleurs échangées. Sans Armageddon,
 * chacun garde son temps. Avec, les temps restent attachés à la couleur : les blancs gardent le
 * temps le plus long, sinon les noirs cumuleraient ce temps et la nulle qui les fait gagner.
 */
export function configurationDeRevanche(configuration: Configuration): Configuration {
  const inversee = inverserLesCouleurs(configuration);
  if (configuration.armageddon !== true) {
    return inversee;
  }
  return { ...inversee, minutes: [...configuration.minutes] };
}
