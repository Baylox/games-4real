import { entierAleatoire, melanger } from '../../intrus/domaine/hasard';
import { ErreurJeu } from './erreurs';
import type { Alea, Paire, Tuyau } from './types';

/** Les voleurs, dans l'ordre de la tablée. */
export function tirerVoleurs(sieges: number, nombre: number, alea: Alea): number[] {
  return melanger(
    Array.from({ length: sieges }, (_, id) => id),
    alea,
  )
    .slice(0, nombre)
    .sort((a, b) => a - b);
}

export const memePaire = (une: Paire, autre: Paire): boolean =>
  une.includes(autre[0]) && une.includes(autre[1]);

export const ranger = ([un, deux]: Paire): Paire => (un < deux ? [un, deux] : [deux, un]);

export const sontDuMemeCamp = (voleurs: readonly number[], [un, deux]: Paire): boolean =>
  voleurs.includes(un) === voleurs.includes(deux);

/**
 * Un tuyau vrai. Il ne parle jamais de celui qui écoute (`null` : toute la table), ni d'une paire
 * déjà sortie : sinon, un doublon prouverait à lui seul que quelqu'un a menti.
 */
export function tirerTuyau(
  voleurs: readonly number[],
  sieges: number,
  auditeur: number | null,
  sorties: readonly Paire[],
  alea: Alea,
): Tuyau {
  const paires: Paire[] = [];
  for (let un = 0; un < sieges; un++) {
    for (let deux = un + 1; deux < sieges; deux++) {
      const paire: Paire = [un, deux];
      if (un !== auditeur && deux !== auditeur && !sorties.some((s) => memePaire(s, paire))) {
        paires.push(paire);
      }
    }
  }
  const paire = paires[entierAleatoire(paires.length, alea)];
  return { paire, memeCamp: sontDuMemeCamp(voleurs, paire) };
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
