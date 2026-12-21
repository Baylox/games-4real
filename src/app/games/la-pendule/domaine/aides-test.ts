import type { Configuration } from './types';

export function figer<T>(valeur: T): T {
  if (valeur !== null && typeof valeur === 'object' && !Object.isFrozen(valeur)) {
    Object.freeze(valeur);
    for (const cle of Object.keys(valeur)) {
      figer((valeur as Record<string, unknown>)[cle]);
    }
  }
  return valeur;
}

export function erreurDeCode(code: string): (erreur: unknown) => boolean {
  return (erreur) => erreur instanceof Error && (erreur as { code?: unknown }).code === code;
}

/** La partie de l'exemple des règles : Léa a les blancs et 15 minutes, Bruno les noirs et 5. */
export function configuration(surcharge: Partial<Configuration> = {}): Configuration {
  return { prenoms: ['Léa', 'Bruno'], minutes: [15, 5], ajout: 0, ...surcharge };
}
