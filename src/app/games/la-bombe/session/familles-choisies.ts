import type { Stockage } from '../../../core/stockage/stockage';
import { famillesCochees, famillesEcartees } from '../domaine/familles';
import { CLE_FAMILLES_ECARTEES_BOMBE } from './cles';
import { FAMILLES_BOMBE } from './donnees';

/** La famille « Pour les petits », retirée : le jeu s'adresse à des adultes. */
const FAMILLE_RETIREE = 'pour-les-petits';

/** Les autres familles proposées avant ce retrait. */
const FAMILLES_D_AVANT_LE_RETRAIT: readonly string[] = [
  'a-la-maison',
  'nature-et-animaux',
  'a-table',
  'fetes-et-noel',
  'loisirs-et-culture',
  'voyages',
  'jeux-de-lettres',
];

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

const toutes = (): string[] => FAMILLES_BOMBE.map((famille) => famille.id);

/**
 * Un appareil qui ne gardait que « Pour les petits » avait écarté toutes les autres familles de
 * l'époque, sans elle. Depuis le retrait, chaque choix enregistré la compte parmi les écartées :
 * un choix récent ne se confond donc jamais avec cet ancien choix.
 */
function neGardaitQueLaFamilleRetiree(ecartees: readonly string[]): boolean {
  return (
    !ecartees.includes(FAMILLE_RETIREE) &&
    FAMILLES_D_AVANT_LE_RETRAIT.every((id) => ecartees.includes(id))
  );
}

/** Les familles cochées sur l'appareil, dans l'ordre des familles. Toutes sur un appareil neuf. */
export function lireFamillesCochees(stockage: Stockage): string[] {
  const ecartees = stockage.lire<string[]>(CLE_FAMILLES_ECARTEES_BOMBE, [], estListeDeTextes);
  if (neGardaitQueLaFamilleRetiree(ecartees)) {
    return toutes();
  }
  return famillesCochees(toutes(), ecartees);
}

export function enregistrerFamillesCochees(stockage: Stockage, cochees: readonly string[]): void {
  stockage.ecrire(CLE_FAMILLES_ECARTEES_BOMBE, [
    ...famillesEcartees(toutes(), cochees),
    FAMILLE_RETIREE,
  ]);
}
