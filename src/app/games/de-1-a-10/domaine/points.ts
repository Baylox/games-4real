import { capitaineDeLaManche } from './capitaine';
import { bienPlaces } from './rangement';
import type { MancheJouee } from './types';

/** Ce que marque un joueur rangé à la bonne place. */
export const POINTS_PAR_BONNE_PLACE = 1;
/** Ce que marque en plus le capitaine quand tout l'ordre est juste. */
export const BONUS_DU_CAPITAINE = 2;

/** Points de la manche, joueur par joueur dans l'ordre de la tablée. */
export function pointsDeLaManche(manche: MancheJouee, capitaine: number): number[] {
  const places = bienPlaces(manche.ordre, manche.numeros);
  const sansFaute = places.every(Boolean);
  return places.map(
    (bienPlace, joueur) =>
      (bienPlace ? POINTS_PAR_BONNE_PLACE : 0) +
      (sansFaute && joueur === capitaine ? BONUS_DU_CAPITAINE : 0),
  );
}

/** Points de toute la partie. `manches` : les manches jouées, dans l'ordre, à partir de la première. */
export function pointsDeLaPartie(nombreJoueurs: number, manches: readonly MancheJouee[]): number[] {
  return cumuler(
    nombreJoueurs,
    manches.map((manche, index) =>
      pointsDeLaManche(manche, capitaineDeLaManche(index + 1, nombreJoueurs)),
    ),
  );
}

/** Nombre de manches où chaque joueur a été rangé à la bonne place. */
export function bonnesPlacesDeLaPartie(
  nombreJoueurs: number,
  manches: readonly MancheJouee[],
): number[] {
  return cumuler(
    nombreJoueurs,
    manches.map((manche) =>
      bienPlaces(manche.ordre, manche.numeros).map((bienPlace) => (bienPlace ? 1 : 0)),
    ),
  );
}

function cumuler(nombreJoueurs: number, parManche: readonly (readonly number[])[]): number[] {
  return Array.from({ length: nombreJoueurs }, (_, joueur) =>
    parManche.reduce((somme, valeurs) => somme + valeurs[joueur], 0),
  );
}
