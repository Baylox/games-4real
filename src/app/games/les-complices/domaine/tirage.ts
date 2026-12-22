import { entierAleatoire, melanger } from '../../intrus/domaine/hasard';
import { ErreurJeu } from './erreurs';
import type { Alea, Paire } from './types';

/** Deux joueurs au hasard, dans l'ordre de la tablée. */
export function tirerComplices(nombre: number, alea: Alea): Paire {
  const premier = entierAleatoire(nombre, alea);
  const ecart = 1 + entierAleatoire(nombre - 1, alea);
  const second = (premier + ecart) % nombre;
  return premier < second ? [premier, second] : [second, premier];
}

/** L'alibi de chaque joueur : le même pour les deux complices, un différent par innocent. */
export function distribuerAlibis(
  lieux: readonly string[],
  dejaVus: readonly string[],
  complices: Paire,
  nombre: number,
  alea: Alea,
): string[] {
  const [commun, ...autres] = tirerNouveaux(lieux, dejaVus, nombre - 1, alea);
  return Array.from({ length: nombre }, (_, joueur) =>
    complices.includes(joueur) ? commun : (autres.pop() as string),
  );
}

/** D'abord ce qui n'est pas encore passé sur l'appareil, puis le reste ; jamais deux fois le même. */
export function tirerNouveaux(
  liste: readonly string[],
  dejaVus: readonly string[],
  nombre: number,
  alea: Alea,
): string[] {
  if (liste.length < nombre) {
    throw new ErreurJeu('LISTE_TROP_COURTE');
  }
  const nouveaux = liste.filter((texte) => !dejaVus.includes(texte));
  const anciens = liste.filter((texte) => dejaVus.includes(texte));
  return [...melanger(nouveaux, alea), ...melanger(anciens, alea)].slice(0, nombre);
}
