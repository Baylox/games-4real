import type { Alea, Configuration, Piece } from './types';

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

/**
 * Un tirage qui donne ces paires, dans l'ordre : la première aux blancs, la seconde aux noirs.
 * Les pièces sont tirées dans l'ordre tours, fous, cavaliers.
 */
export function aleaDesPaires(blancs: Piece, noirs: Piece): Alea {
  const position: Record<Piece, number> = { tour: 0.1, fou: 0.5, cavalier: 0.9 };
  const tirages = [position[blancs], position[noirs]];
  let rang = 0;
  return () => tirages[rang++ % tirages.length];
}

/**
 * La partie de l'exemple des règles : Léa a les blancs, Papi les noirs, sans limite de temps, une
 * accusation chacun.
 */
export function configuration(surcharge: Partial<Configuration> = {}): Configuration {
  return {
    prenoms: ['Léa', 'Papi'],
    avecPendule: false,
    minutes: [5, 5],
    ajout: 0,
    accusations: [1, 1],
    ...surcharge,
  };
}
