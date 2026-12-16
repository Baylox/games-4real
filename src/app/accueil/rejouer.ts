import { lireDernierJeu } from '../core/dernier-jeu/dernier-jeu';
import type { Stockage } from '../core/stockage/stockage';

/** Ce que l'accueil doit savoir d'un jeu pour proposer d'y rejouer. */
export interface JeuRelancable {
  readonly id: string;
  readonly configurationRetenue: (stockage: Stockage, prenoms: readonly string[]) => object | null;
}

/**
 * Le dernier jeu lancé, à proposer en tête de l'accueil. Aucun quand une partie est en cours
 * (« Reprendre » passe avant), ni quand les joueurs présents ne permettent pas ce jeu.
 */
export function jeuARejouer<J extends JeuRelancable>(
  jeux: readonly J[],
  stockage: Stockage,
  presents: readonly string[],
  partieEnCours: boolean,
): J | null {
  if (partieEnCours) {
    return null;
  }
  const idDernierJeu = lireDernierJeu(stockage);
  const jeu = jeux.find((candidat) => candidat.id === idDernierJeu);
  if (jeu === undefined) {
    return null;
  }
  return jeu.configurationRetenue(stockage, presents) === null ? null : jeu;
}
