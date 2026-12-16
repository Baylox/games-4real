import { couleurDuPrenom, type CouleurDuJoueur } from '../../core/joueurs/couleurs';

export const TEINTES = ['or', 'griotte', 'sapin', 'givre', 'cuivre', 'prune', 'pistache'] as const;

export type Teinte = (typeof TEINTES)[number];

/** Donne la teinte d'un joueur d'après son prénom : la seule façon de colorer une papillote. */
export type TeinteDuPrenom = (prenom: string) => Teinte;

/** La teinte de la papillote d'un joueur : celle de sa couleur, quelle que soit sa place. */
export function teinteDuPrenom(couleurs: readonly CouleurDuJoueur[], prenom: string): Teinte {
  return TEINTES[couleurDuPrenom(couleurs, prenom) % TEINTES.length];
}
