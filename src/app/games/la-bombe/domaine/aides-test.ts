import type { Alea, Configuration, Horloge } from './types';

export function mulberry32(graine: number): Alea {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Horloge arrêtée à l'instant donné, en millisecondes. */
export function horlogeFigee(instant = 0): Horloge {
  return () => instant;
}

export const GRAINES: readonly number[] = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);

export function pourChaqueGraine(verification: (alea: Alea, graine: number) => void): void {
  for (const graine of GRAINES) {
    verification(mulberry32(graine), graine);
  }
}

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

export const THEMES: readonly string[] = figer([
  'Un animal de la ferme',
  'Un fruit',
  'Un prénom qui commence par M',
  'Une couleur',
  'Un métier',
  'Un instrument de musique',
]);

export function configuration(surcharge: Partial<Configuration> = {}): Configuration {
  return { prenoms: prenoms(4), manches: 3, ...surcharge };
}
