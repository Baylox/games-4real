import { estAjout, estMinutes } from '../../la-pendule/domaine/configuration';
import { ErreurJeu } from './erreurs';
import type { Configuration } from './types';

export { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

/**
 * Deux joueurs différents. Avec la pendule, le temps de chacun et l'ajout de La pendule d’échecs ;
 * sans elle, les temps gardés prêts pour la partie suivante se valident de la même façon.
 */
export function validerConfiguration(configuration: Configuration): void {
  const { prenoms, avecPendule, minutes, ajout } = configuration;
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
  if (avecPendule !== undefined && typeof avecPendule !== 'boolean') {
    throw new ErreurJeu('TEMPS_INVALIDE');
  }
  if (
    (avecPendule === true || minutes !== undefined) &&
    !(Array.isArray(minutes) && minutes.length === 2 && minutes.every(estMinutes))
  ) {
    throw new ErreurJeu('TEMPS_INVALIDE');
  }
  if ((avecPendule === true || ajout !== undefined) && !estAjout(ajout)) {
    throw new ErreurJeu('AJOUT_INVALIDE');
  }
}

/** Les mêmes joueurs, couleurs échangées : chacun garde son temps, et la pendule reste. */
export function inverserLesCouleurs(configuration: Configuration): Configuration {
  return {
    ...configuration,
    prenoms: [...configuration.prenoms].reverse(),
    ...(configuration.minutes === undefined
      ? {}
      : { minutes: [...configuration.minutes].reverse() }),
  };
}
