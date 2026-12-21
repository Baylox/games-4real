import type { Joueur } from './types';

/** Réponse à l'enquête : le provocateur a le mot des civils ; le joueur sans mot et les intrus, non. */
export function aLeMotDesCivils(joueur: Joueur): boolean {
  return joueur.role === 'civil' || joueur.role === 'dindon';
}
