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

/** La partie de l'exemple des règles : Léa a les blancs, Bruno les noirs. */
export function configuration(surcharge: Partial<Configuration> = {}): Configuration {
  return { prenoms: ['Léa', 'Bruno'], ...surcharge };
}

/** La même partie avec la pendule : 5 minutes chacun, sans ajout. */
export function avecPendule(surcharge: Partial<Configuration> = {}): Configuration {
  return configuration({ avecPendule: true, minutes: [5, 5], ajout: 0, ...surcharge });
}

/** Un hasard qui rend toujours `valeur`, entre 0 (inclus) et 1 (exclu). */
export const toujours =
  (valeur: number): (() => number) =>
  () =>
    valeur;
