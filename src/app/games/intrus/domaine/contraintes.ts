import { entierAleatoire } from './hasard';
import type { Alea } from './types';

const CONTRAINTES_A_TIRER = [
  'verbe',
  'adjectif',
  'lieu',
  'couleur',
  'aliment',
  'prenom',
  'metier',
  'objet',
  'personne',
  'emotion',
] as const;

/**
 * Contraintes d'orthographe, qui ne se tirent plus : un indice ne s'épelle pas. Une partie
 * enregistrée avant leur retrait se relit et finit son tour avec elles.
 */
export const CONTRAINTES_RETIREES = ['court', 'long', 'voyelle', 'sans-e'] as const;

export type IdContrainte =
  (typeof CONTRAINTES_A_TIRER)[number] | (typeof CONTRAINTES_RETIREES)[number];

/** Variante « contrainte du tour » : une règle de plus que tous les indices du tour doivent respecter. */
export const CONTRAINTES: readonly IdContrainte[] = CONTRAINTES_A_TIRER;

export function estContrainte(valeur: unknown): valeur is IdContrainte {
  return [...CONTRAINTES, ...CONTRAINTES_RETIREES].includes(valeur as IdContrainte);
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
