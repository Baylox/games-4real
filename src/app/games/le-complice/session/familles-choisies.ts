import type { Stockage } from '../../../core/stockage/stockage';
import { famillesCochees, famillesEcartees } from '../domaine/familles';
import { CLE_FAMILLES_ECARTEES_COMPLICE } from './cles';
import { FAMILLES_COMPLICE } from './donnees';

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

const toutes = (): string[] => FAMILLES_COMPLICE.map((famille) => famille.id);

/** Les familles cochées sur l'appareil, dans l'ordre des familles. Toutes sur un appareil neuf. */
export function lireFamillesCochees(stockage: Stockage): string[] {
  return famillesCochees(
    toutes(),
    stockage.lire<string[]>(CLE_FAMILLES_ECARTEES_COMPLICE, [], estListeDeTextes),
  );
}

export function enregistrerFamillesCochees(stockage: Stockage, cochees: readonly string[]): void {
  stockage.ecrire(CLE_FAMILLES_ECARTEES_COMPLICE, famillesEcartees(toutes(), cochees));
}
