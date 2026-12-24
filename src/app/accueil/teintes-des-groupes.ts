import type { FamilleDeJeu } from '../games/groupes';
import type { Teinte } from '../shared/ui/teintes';

/** La couleur des cartes de chaque groupe, pour le repérer d'un coup d'œil. */
export const TEINTE_DU_GROUPE: Readonly<Record<FamilleDeJeu, Teinte>> = {
  menteurs: 'griotte',
  cartes: 'sapin',
  vite: 'cuivre',
  echiquier: 'prune',
};
