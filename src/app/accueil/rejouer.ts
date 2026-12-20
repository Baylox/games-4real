import { lireDernierJeu } from '../core/dernier-jeu/dernier-jeu';
import type { Stockage } from '../core/stockage/stockage';

/**
 * Monte la configuration d'une nouvelle partie à partir des réglages retenus et des joueurs
 * présents, `null` quand ces joueurs ne permettent pas le jeu.
 */
export type ConfigurationRetenue = (
  stockage: Stockage,
  prenoms: readonly string[],
) => object | null;

/** Ce que l'accueil doit savoir d'un jeu pour proposer d'y rejouer. */
export interface JeuRelancable {
  readonly id: string;
  /**
   * Charge à la demande `configurationRetenue` du jeu : ses réglages tirent les données du jeu
   * (questions, paires, thèmes), qui n'ont pas leur place dans le chargement initial du site.
   */
  readonly chargerConfigurationRetenue: () => Promise<ConfigurationRetenue>;
}

/**
 * Le dernier jeu lancé, candidat à « Rejouer » en tête de l'accueil. Aucun quand une partie est
 * en cours (« Reprendre » passe avant). Seuls les réglages de ce jeu-là sont ensuite chargés.
 */
export function dernierJeuARejouer<J extends JeuRelancable>(
  jeux: readonly J[],
  stockage: Stockage,
  partieEnCours: boolean,
): J | null {
  if (partieEnCours) {
    return null;
  }
  const idDernierJeu = lireDernierJeu(stockage);
  return jeux.find((candidat) => candidat.id === idDernierJeu) ?? null;
}

/**
 * Le jeu à proposer : le candidat, une fois ses réglages chargés, si les joueurs présents le
 * permettent.
 */
export function jeuARejouer<J extends JeuRelancable>(
  candidat: J | null,
  configurationRetenue: ConfigurationRetenue | null,
  stockage: Stockage,
  presents: readonly string[],
): J | null {
  if (candidat === null || configurationRetenue === null) {
    return null;
  }
  return configurationRetenue(stockage, presents) === null ? null : candidat;
}
