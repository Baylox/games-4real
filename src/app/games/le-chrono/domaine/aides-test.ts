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

export const PRENOMS: readonly string[] = [
  'Alice',
  'Bruno',
  'Chloé',
  'David',
  'Emma',
  'Fanny',
  'Gabin',
  'Hugo',
  'Inès',
  'Jules',
  'Katia',
  'Léo',
  'Manon',
];

export function prenoms(nombre: number): string[] {
  return PRENOMS.slice(0, nombre);
}

export function configuration(surcharge: Partial<Configuration> = {}): Configuration {
  return { prenoms: prenoms(3), manches: 3, ...surcharge };
}
