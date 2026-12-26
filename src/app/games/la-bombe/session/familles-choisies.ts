import type { Stockage } from '../../../core/stockage/stockage';
import { famillesCochees, famillesEcartees } from '../domaine/familles';
import {
  CLE_FAMILLES_ECARTEES_BOMBE,
  CLE_REGLAGES_BOMBE,
  CLE_THEMES_FAMILLE_COCHES_BOMBE,
  CLE_THEMES_JOUES_BOMBE,
} from './cles';
import { FAMILLES_BOMBE } from './donnees';
import { ID_FAMILLE_THEMES, themesFamilleEnregistres } from './themes-famille';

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

/** « Commence par », « finit par » : ces thèmes demandent d'épeler, ils se cochent exprès. */
const FAMILLES_DECOCHEES_PAR_DEFAUT: readonly string[] = ['jeux-de-lettres'];

const existe = (valeur: unknown): valeur is unknown => valeur !== null;

/** Une partie a déjà été lancée sur cet appareil, avec les familles telles qu'elles étaient. */
function aDejaJoue(stockage: Stockage): boolean {
  return [CLE_REGLAGES_BOMBE, CLE_THEMES_JOUES_BOMBE].some(
    (cle) => stockage.lire<unknown>(cle, null, existe) !== null,
  );
}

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

const estVrai = (valeur: unknown): valeur is true => valeur === true;

/**
 * « Thèmes de la famille » ne compte que cochée exprès et tant qu'elle a un thème : vidée, elle
 * disparaît de la configuration et ne peut pas laisser lancer une partie sans thème.
 */
function themesFamilleCoches(stockage: Stockage): boolean {
  return (
    stockage.lire<boolean>(CLE_THEMES_FAMILLE_COCHES_BOMBE, false, estVrai) &&
    themesFamilleEnregistres(stockage).length > 0
  );
}

/**
 * Les familles du jeu cochées sur l'appareil, dans l'ordre des familles. Sur un appareil neuf,
 * toutes sauf « Jeux de lettres » ; sur un appareil qui a déjà joué sans y toucher, toutes, comme
 * avant.
 */
function famillesDuJeuCochees(stockage: Stockage): string[] {
  const ecartees = stockage.lire<string[]>(
    CLE_FAMILLES_ECARTEES_BOMBE,
    aDejaJoue(stockage) ? [] : [...FAMILLES_DECOCHEES_PAR_DEFAUT],
    estListeDeTextes,
  );
  if (neGardaitQueLaFamilleRetiree(ecartees)) {
    return toutes();
  }
  return famillesCochees(toutes(), ecartees);
}

/**
 * Les familles cochées sur l'appareil, dans l'ordre où elles s'affichent : « Thèmes de la
 * famille » en tête si elle est cochée, puis celles du jeu.
 */
export function lireFamillesCochees(stockage: Stockage): string[] {
  const duJeu = famillesDuJeuCochees(stockage);
  return themesFamilleCoches(stockage) ? [ID_FAMILLE_THEMES, ...duJeu] : duJeu;
}

/**
 * Les familles du jeu se retiennent par celles qu'on décoche : une famille ajoutée au jeu plus tard
 * arrive cochée. « Thèmes de la famille », elle, se retient cochée : elle ne l'est pas d'emblée.
 */
export function enregistrerFamillesCochees(stockage: Stockage, cochees: readonly string[]): void {
  stockage.ecrire(CLE_FAMILLES_ECARTEES_BOMBE, [
    ...famillesEcartees(toutes(), cochees),
    FAMILLE_RETIREE,
  ]);
  stockage.ecrire(CLE_THEMES_FAMILLE_COCHES_BOMBE, cochees.includes(ID_FAMILLE_THEMES));
}

/**
 * Au lancement d'une partie, écrit les familles cochées même si personne n'y a touché : l'appareil
 * n'est plus neuf ensuite, et ses familles ne doivent pas changer pour autant.
 */
export function fixerLesFamilles(stockage: Stockage): void {
  enregistrerFamillesCochees(stockage, lireFamillesCochees(stockage));
}
