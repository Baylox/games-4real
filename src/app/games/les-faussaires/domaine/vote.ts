import { NOMBRE_DE_FAUSSAIRES } from './nuit';
import type { Camp } from './types';

/** À la seconde erreur de la table, les faussaires gagnent. */
export const ERREURS_POUR_PERDRE = 2;

/** Au plus trois nuits : la troisième, un faussaire démasqué et une erreur, le vote décide de tout. */
export const NUITS_AU_PLUS = NOMBRE_DE_FAUSSAIRES + ERREURS_POUR_PERDRE - 1;

/** Le nombre de voix contre chaque joueur. */
export function voixDe(votes: readonly (number | null)[]): number[] {
  return votes.map((_, id) => votes.filter((suspect) => suspect === id).length);
}

/** Ceux qui ont le plus de voix : un seul, sauf égalité. */
export function exAequo(votes: readonly (number | null)[]): number[] {
  const voix = voixDe(votes);
  const maximum = Math.max(...voix);
  return voix.flatMap((nombre, id) => (nombre === maximum ? [id] : []));
}

/** Le premier joueur à partir de cette place, un faussaire démasqué étant sauté. */
export function prochainNonDemasque(
  place: number,
  demasques: readonly number[],
  nombreJoueurs: number,
): number {
  let joueur = place % nombreJoueurs;
  while (demasques.includes(joueur)) {
    joueur = (joueur + 1) % nombreJoueurs;
  }
  return joueur;
}

/**
 * Qui tranche si l'égalité dure à main levée : celui qui a parlé en premier, ou le suivant de la
 * tablée s'il est lui-même ex æquo ou démasqué. Si toute la table est ex æquo, il tranche quand même.
 */
export function arbitre(
  premierAParler: number,
  exAequo: readonly number[],
  demasques: readonly number[],
  nombreJoueurs: number,
): number {
  for (let ecart = 0; ecart < nombreJoueurs; ecart++) {
    const joueur = (premierAParler + ecart) % nombreJoueurs;
    if (!exAequo.includes(joueur) && !demasques.includes(joueur)) {
      return joueur;
    }
  }
  return premierAParler;
}

export interface Bilan {
  readonly demasques: number;
  readonly erreurs: number;
}

/** `designes` : les joueurs déjà désignés par la table, dans l'ordre des jours. */
export function bilan(faussaires: readonly number[], designes: readonly number[]): Bilan {
  const demasques = designes.filter((id) => faussaires.includes(id)).length;
  return { demasques, erreurs: designes.length - demasques };
}

/** Le camp qui a gagné, `null` tant que la partie continue. */
export function vainqueur(faussaires: readonly number[], designes: readonly number[]): Camp | null {
  const { demasques, erreurs } = bilan(faussaires, designes);
  if (demasques >= NOMBRE_DE_FAUSSAIRES) {
    return 'honnete';
  }
  return erreurs >= ERREURS_POUR_PERDRE ? 'faussaire' : null;
}
