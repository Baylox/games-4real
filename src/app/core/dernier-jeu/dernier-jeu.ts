import type { Stockage } from '../stockage/stockage';

/** L'identifiant, dans le registre, du dernier jeu lancé sur l'appareil. */
export const CLE_DERNIER_JEU = 'dernier-jeu';

const estIdentifiant = (valeur: unknown): valeur is string =>
  typeof valeur === 'string' && valeur !== '';

export function lireDernierJeu(stockage: Stockage): string | null {
  return stockage.lire<string | null>(CLE_DERNIER_JEU, null, estIdentifiant);
}

export function enregistrerDernierJeu(stockage: Stockage, idJeu: string): void {
  stockage.ecrire(CLE_DERNIER_JEU, idJeu);
}
