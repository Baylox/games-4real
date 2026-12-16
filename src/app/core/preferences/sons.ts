import type { Stockage } from '../stockage/stockage';

export const CLE_SONS = 'preferences:sons';

const estBooleen = (valeur: unknown): valeur is boolean => typeof valeur === 'boolean';

export function lireSons(stockage: Stockage): boolean {
  return stockage.lire<boolean>(CLE_SONS, true, estBooleen);
}

export function enregistrerSons(stockage: Stockage, actifs: boolean): void {
  stockage.ecrire(CLE_SONS, actifs);
}
