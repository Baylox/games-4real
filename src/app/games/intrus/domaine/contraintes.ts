import { entierAleatoire } from './hasard';
import type { Alea } from './types';

/** Variante « contrainte du tour » : une règle de plus que tous les indices du tour doivent respecter. */
export const CONTRAINTES = [
  'verbe',
  'adjectif',
  'court',
  'long',
  'voyelle',
  'sans-e',
  'lieu',
  'couleur',
  'aliment',
  'prenom',
] as const;

export type IdContrainte = (typeof CONTRAINTES)[number];

export function estContrainte(valeur: unknown): valeur is IdContrainte {
  return CONTRAINTES.includes(valeur as IdContrainte);
}

/** Tire la contrainte du tour : jamais une déjà jouée tant qu'il en reste, jamais deux fois de suite la même. */
export function tirerContrainte(dejaTirees: readonly IdContrainte[], alea: Alea): IdContrainte {
  const nouvelles = CONTRAINTES.filter((contrainte) => !dejaTirees.includes(contrainte));
  const precedente = dejaTirees.at(-1);
  const candidates =
    nouvelles.length > 0
      ? nouvelles
      : CONTRAINTES.filter((contrainte) => contrainte !== precedente);
  return candidates[entierAleatoire(candidates.length, alea)];
}
