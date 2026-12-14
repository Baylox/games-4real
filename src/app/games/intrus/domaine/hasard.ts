import type { Alea } from './types';

export function entierAleatoire(borneExclue: number, alea: Alea): number {
  return Math.floor(alea() * borneExclue);
}

export function melanger<T>(elements: readonly T[], alea: Alea): T[] {
  const resultat = [...elements];
  for (let i = resultat.length - 1; i > 0; i--) {
    const j = entierAleatoire(i + 1, alea);
    [resultat[i], resultat[j]] = [resultat[j], resultat[i]];
  }
  return resultat;
}
