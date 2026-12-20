import { lireDernierJeu } from '../core/dernier-jeu/dernier-jeu';
import type { Stockage } from '../core/stockage/stockage';

/** Ce que l'accueil doit savoir d'un jeu pour proposer d'y reprendre une partie. */
export interface JeuReprenable {
  readonly id: string;
  readonly cleSession: string;
  /** Dit si la valeur lue sous `cleSession` est une partie arrêtée en chemin, à reprendre. */
  readonly partieAReprendre: (session: unknown) => boolean;
}

const estPresent = (valeur: unknown): valeur is object =>
  typeof valeur === 'object' && valeur !== null;

/**
 * La partie à proposer sous « Reprendre la partie ». Lancer un jeu n'efface pas la partie laissée
 * en plan dans un autre : quand plusieurs sont en cours, celle du dernier jeu lancé passe avant ;
 * sinon, le premier jeu du registre qui en a une.
 */
export function partieEnCours<J extends JeuReprenable>(
  jeux: readonly J[],
  stockage: Stockage,
): J | undefined {
  const enCours = jeux.filter((jeu) =>
    jeu.partieAReprendre(stockage.lire<object | null>(jeu.cleSession, null, estPresent)),
  );
  const idDernierJeu = lireDernierJeu(stockage);
  return enCours.find((jeu) => jeu.id === idDernierJeu) ?? enCours[0];
}
