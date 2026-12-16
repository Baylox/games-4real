import { ErreurJeu } from './erreurs';

/** Avant que le capitaine n'y touche : l'ordre de la tablée, qui ne dit rien des numéros. */
export function ordreInitial(nombreJoueurs: number): number[] {
  return Array.from({ length: nombreJoueurs }, (_, joueur) => joueur);
}

/** Fait monter d'une place le joueur rangé à `place`. Le premier reste en haut. */
export function monter(ordre: readonly number[], place: number): readonly number[] {
  exigerPlace(ordre, place);
  return place === 0 ? ordre : echanger(ordre, place - 1, place);
}

/** Fait descendre d'une place le joueur rangé à `place`. Le dernier reste en bas. */
export function descendre(ordre: readonly number[], place: number): readonly number[] {
  exigerPlace(ordre, place);
  return place === ordre.length - 1 ? ordre : echanger(ordre, place, place + 1);
}

/** Vrai si la valeur range chacun des joueurs une fois et une seule. */
export function estOrdre(valeur: unknown, nombreJoueurs: number): valeur is number[] {
  return (
    Array.isArray(valeur) &&
    valeur.length === nombreJoueurs &&
    new Set(valeur).size === nombreJoueurs &&
    valeur.every((joueur) => Number.isInteger(joueur) && joueur >= 0 && joueur < nombreJoueurs)
  );
}

/** Les joueurs du plus petit numéro au plus grand. */
export function ordreJuste(numeros: readonly number[]): number[] {
  return ordreInitial(numeros.length).sort((a, b) => numeros[a] - numeros[b]);
}

/** Pour chaque joueur, dans l'ordre de la tablée : est-il rangé à la bonne place ? */
export function bienPlaces(ordre: readonly number[], numeros: readonly number[]): boolean[] {
  const juste = ordreJuste(numeros);
  const resultat = numeros.map(() => false);
  ordre.forEach((joueur, place) => {
    resultat[joueur] = juste[place] === joueur;
  });
  return resultat;
}

export function toutEstJuste(ordre: readonly number[], numeros: readonly number[]): boolean {
  return bienPlaces(ordre, numeros).every(Boolean);
}

function exigerPlace(ordre: readonly number[], place: number): void {
  if (!Number.isInteger(place) || place < 0 || place >= ordre.length) {
    throw new ErreurJeu('PLACE_INVALIDE');
  }
}

function echanger(ordre: readonly number[], haut: number, bas: number): number[] {
  const copie = [...ordre];
  [copie[haut], copie[bas]] = [copie[bas], copie[haut]];
  return copie;
}
