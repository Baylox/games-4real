import type { Joueur } from './types';

/** Ce que marque le vainqueur au classement de la soirée. Une nulle ne rapporte rien. */
export const POINTS_DE_LA_VICTOIRE = 3;

/** Les points des blancs et des noirs, d'après le vainqueur (`null` pour une nulle). */
export function pointsDeLaPartie(vainqueur: Joueur | null): [number, number] {
  return [
    vainqueur === 0 ? POINTS_DE_LA_VICTOIRE : 0,
    vainqueur === 1 ? POINTS_DE_LA_VICTOIRE : 0,
  ];
}
