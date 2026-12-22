import { ErreurJeu } from './erreurs';
import { formatDe } from './format';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';
import type { Configuration, DureeDeDiscussion } from './types';

export { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './joueurs';

export const DISCUSSIONS_POSSIBLES = [3, 4, 5] as const satisfies readonly DureeDeDiscussion[];

/** Une petite table a moins à se raconter : la partie tient en un quart d'heure. */
export function discussionParDefaut(nombreJoueurs: number): DureeDeDiscussion {
  return formatDe(nombreJoueurs).vote === 'doigt' ? 3 : 4;
}

export function estDureeDeDiscussion(valeur: unknown): valeur is DureeDeDiscussion {
  return DISCUSSIONS_POSSIBLES.includes(valeur as DureeDeDiscussion);
}

const normaliser = (prenom: string): string => prenom.trim().toLocaleLowerCase('fr');

export function validerConfiguration({ prenoms, discussion }: Configuration): void {
  if (prenoms.length < JOUEURS_MINIMUM) {
    throw new ErreurJeu('PAS_ASSEZ_DE_JOUEURS');
  }
  if (prenoms.length > JOUEURS_MAXIMUM) {
    throw new ErreurJeu('TROP_DE_JOUEURS');
  }
  const normalises = prenoms.map(normaliser);
  if (normalises.includes('')) {
    throw new ErreurJeu('PRENOM_VIDE');
  }
  if (new Set(normalises).size !== normalises.length) {
    throw new ErreurJeu('PRENOM_EN_DOUBLE');
  }
  if (!estDureeDeDiscussion(discussion)) {
    throw new ErreurJeu('DISCUSSION_INVALIDE');
  }
}
