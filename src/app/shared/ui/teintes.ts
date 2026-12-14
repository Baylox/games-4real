import { memePrenom } from '../../core/joueurs/joueurs';

export const TEINTES = ['or', 'griotte', 'sapin', 'givre', 'cuivre', 'prune', 'pistache'] as const;

export type Teinte = (typeof TEINTES)[number];

export function teinteDuJoueur(position: number): Teinte {
  const nombre = TEINTES.length;
  return TEINTES[((Math.trunc(position) % nombre) + nombre) % nombre];
}

export function teinteDuPrenom(prenoms: readonly string[], prenom: string): Teinte {
  return teinteDuJoueur(prenoms.findIndex((autre) => memePrenom(autre, prenom)));
}
