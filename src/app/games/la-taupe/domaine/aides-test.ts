import type { Configuration } from './types';

export { erreurDeCode, figer } from '../../la-pendule/domaine/aides-test';

/** La partie de l'exemple des règles : Léa et Tom ont les blancs, Bruno et Chloé les noirs. */
export function configuration(surcharge: Partial<Configuration> = {}): Configuration {
  return { prenoms: ['Léa', 'Bruno', 'Tom', 'Chloé'], minutes: 10, ...surcharge };
}

/** La même table, avec un juré ou deux. */
export const AVEC_EMMA = ['Léa', 'Bruno', 'Tom', 'Chloé', 'Emma'];
export const AVEC_EMMA_ET_FARID = [...AVEC_EMMA, 'Farid'];
