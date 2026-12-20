import type { Configuration, MancheJouee } from './types';

export const POINTS_PAR_BONNE_REPONSE = 1;
/** Pour chaque joueur qui a désigné le complice. */
export const POINTS_POUR_LE_COMPLICE_DESIGNE = 2;
/** Pour le complice, si moins de la moitié des autres l'ont désigné. */
export const POINTS_DU_COMPLICE_INAPERCU = 3;

export interface DetailDesPoints {
  readonly bonnesReponses: number;
  readonly aDesigneLeComplice: boolean;
  /** Vrai pour le complice seulement, quand moins de la moitié des autres l'ont désigné. */
  readonly compliceInapercu: boolean;
  /** Vrai pour le complice démasqué d'une partie avec « Complice démasqué, complice ruiné » : 0 point. */
  readonly compliceRuine: boolean;
  readonly points: number;
}

/** Ce qui, dans la configuration de la partie, change le barème. Absent : barème de base. */
export type ReglesDesPoints = Pick<Configuration, 'compliceDemasqueRuine'>;

export function voixContre(votes: readonly number[], joueur: number): number {
  return votes.filter((suspect) => suspect === joueur).length;
}

/** Démasqué dès que la moitié au moins des autres joueurs l'ont désigné. */
export function compliceDemasque(votes: readonly number[], complice: number): boolean {
  const autres = votes.length - 1;
  return voixContre(votes, complice) * 2 >= autres;
}

export function detailDeLaManche(
  manche: MancheJouee,
  regles: ReglesDesPoints = {},
): DetailDesPoints[] {
  const { complice, bonnesReponses, votes } = manche;
  const inapercu = !compliceDemasque(votes, complice);
  const ruine = !inapercu && (regles.compliceDemasqueRuine ?? false);
  return bonnesReponses.map((bonnes, joueur) => {
    const aDesigneLeComplice = joueur !== complice && votes[joueur] === complice;
    const compliceInapercu = joueur === complice && inapercu;
    const compliceRuine = joueur === complice && ruine;
    return {
      bonnesReponses: bonnes,
      aDesigneLeComplice,
      compliceInapercu,
      compliceRuine,
      points: compliceRuine
        ? 0
        : bonnes * POINTS_PAR_BONNE_REPONSE +
          (aDesigneLeComplice ? POINTS_POUR_LE_COMPLICE_DESIGNE : 0) +
          (compliceInapercu ? POINTS_DU_COMPLICE_INAPERCU : 0),
    };
  });
}

export function pointsDeLaManche(manche: MancheJouee, regles: ReglesDesPoints = {}): number[] {
  return detailDeLaManche(manche, regles).map((detail) => detail.points);
}

export function pointsDeLaPartie(
  nombreJoueurs: number,
  manches: readonly MancheJouee[],
  regles: ReglesDesPoints = {},
): number[] {
  const totaux = Array.from({ length: nombreJoueurs }, () => 0);
  for (const manche of manches) {
    pointsDeLaManche(manche, regles).forEach((points, joueur) => {
      totaux[joueur] += points;
    });
  }
  return totaux;
}
