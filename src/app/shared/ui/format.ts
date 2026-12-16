import { estEnPause } from '../../core/joueurs/joueurs';

export function formaterPoints(points: number): string {
  return `${points} ${Math.abs(points) >= 2 ? 'points' : 'point'}`;
}

export function formaterJoueurs(nombre: number): string {
  return `${nombre} ${Math.abs(nombre) >= 2 ? 'joueurs' : 'joueur'}`;
}

export function listerPrenoms(prenoms: readonly string[]): string {
  if (prenoms.length <= 1) {
    return prenoms[0] ?? '';
  }
  return `${prenoms.slice(0, -1).join(', ')} et ${prenoms[prenoms.length - 1]}`;
}

const DEBUT_ELIDE = /^(?:[aeiouàâäéèêëîïôöùûüœæh]|y[^aeiouàâäéèêëîïôöùûüœæy])/i;

/** « de Bruno », « d’Emma » : le prénom précédé de « de », élidé devant une voyelle ou un h muet. */
export function dePrenom(prenom: string): string {
  const net = prenom.trim();
  return DEBUT_ELIDE.test(net) ? `d’${net}` : `de ${net}`;
}

export interface PlaceDeTablee {
  readonly prenom: string;
  readonly enPause: boolean;
  /** Ce qui sépare ce prénom du précédent : rien, une virgule, ou « et » avant le dernier. */
  readonly liaison: '' | ', ' | ' et ';
}

/** La tablée prénom par prénom, pour signaler à leur place les joueurs en pause. */
export function detaillerTablee(
  prenoms: readonly string[],
  enPause: readonly string[],
): PlaceDeTablee[] {
  return prenoms.map((prenom, index) => ({
    prenom,
    enPause: estEnPause(enPause, prenom),
    liaison: index === 0 ? '' : index === prenoms.length - 1 ? ' et ' : ', ',
  }));
}
