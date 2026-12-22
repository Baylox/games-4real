import type { Alea, Contrat, Offre } from './types';

export const PLIS_PAR_MANCHE = 6;

/**
 * La liste publique, dans l'ordre où elle s'affiche. Ces huit contrats se recoupent exprès : les
 * plis de chacun en remplissent en général plusieurs, et le compte des plis ne trahit personne.
 */
export const CONTRATS: readonly Contrat[] = [
  'discret',
  'paire',
  'gourmand',
  'dernier',
  'double',
  'suiveur',
  'genereux',
  'jumeau',
];

/** Le voisin d'un joueur : celui qui joue juste après lui. */
export function voisinDe(joueur: number, nombre: number): number {
  return (joueur + 1) % nombre;
}

/** Les plis ramassés par chaque joueur. */
export function compterLesPlis(plis: readonly number[], nombre: number): number[] {
  return Array.from({ length: nombre }, (_, id) => plis.filter((gagnant) => gagnant === id).length);
}

/** Vrai si les plis de la manche remplissent ce contrat pour ce joueur. */
export function estRempli(
  contrat: Contrat,
  joueur: number,
  plis: readonly number[],
  nombre: number,
): boolean {
  const comptes = compterLesPlis(plis, nombre);
  const siens = comptes[joueur];
  const voisin = comptes[voisinDe(joueur, nombre)];
  switch (contrat) {
    case 'discret':
      return siens <= 1;
    case 'paire':
      return siens === 2;
    case 'gourmand':
      return siens === Math.max(...comptes);
    case 'dernier':
      return plis[plis.length - 1] === joueur;
    case 'double':
      return plis.some((gagnant, rang) => gagnant === joueur && plis[rang + 1] === joueur);
    case 'suiveur':
      return siens < voisin;
    case 'genereux':
      return voisin >= 2;
    case 'jumeau':
      return siens >= 1 && comptes.some((compte, id) => id !== joueur && compte === siens);
  }
}

/** Les contrats que ce joueur a pu remplir : seuls ceux-là valent une accusation. */
export function contratsRemplis(
  joueur: number,
  plis: readonly number[],
  nombre: number,
): Contrat[] {
  return CONTRATS.filter((contrat) => estRempli(contrat, joueur, plis, nombre));
}

/** Deux contrats différents par joueur. Deux joueurs peuvent recevoir les mêmes. */
export function tirerOffres(nombre: number, alea: Alea): Offre[] {
  return Array.from({ length: nombre }, () => {
    const premier = Math.floor(alea() * CONTRATS.length);
    const ecart = 1 + Math.floor(alea() * (CONTRATS.length - 1));
    return [CONTRATS[premier], CONTRATS[(premier + ecart) % CONTRATS.length]];
  });
}
