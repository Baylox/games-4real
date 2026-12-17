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

/**
 * « de L’intrus », « de La bombe », « du Complice », « d’Échec et paire » : le titre d'un jeu
 * précédé de « de », contracté devant les articles « Le » et « Les », élidé devant une voyelle. Le
 * titre garde sa majuscule.
 */
export function deJeu(titre: string): string {
  const contraction = /^(Les?) (.+)$/.exec(titre.trim());
  if (contraction === null) {
    return dePrenom(titre);
  }
  const [, article, suite] = contraction;
  const mot = suite.charAt(0).toLocaleUpperCase('fr') + suite.slice(1);
  return `${article === 'Le' ? 'du' : 'des'} ${mot}`;
}

/**
 * « à L’intrus », « à La bombe », « au Complice » : le titre d'un jeu précédé de « à », contracté
 * devant les articles « Le » et « Les ». Le titre garde sa majuscule.
 */
export function aJeu(titre: string): string {
  const contraction = /^(Les?) (.+)$/.exec(titre.trim());
  if (contraction === null) {
    return `à ${titre.trim()}`;
  }
  const [, article, suite] = contraction;
  const mot = suite.charAt(0).toLocaleUpperCase('fr') + suite.slice(1);
  return `${article === 'Le' ? 'au' : 'aux'} ${mot}`;
}
