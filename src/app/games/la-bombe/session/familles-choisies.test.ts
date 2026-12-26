import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import {
  CLE_FAMILLES_ECARTEES_BOMBE,
  CLE_REGLAGES_BOMBE,
  CLE_THEMES_FAMILLE_BOMBE,
  CLE_THEMES_JOUES_BOMBE,
} from './cles';
import { FAMILLES_BOMBE } from './donnees';
import {
  enregistrerFamillesCochees,
  fixerLesFamilles,
  lireFamillesCochees,
} from './familles-choisies';
import { ID_FAMILLE_THEMES } from './themes-famille';

const TOUTES = FAMILLES_BOMBE.map((famille) => famille.id);

const PAR_DEFAUT = TOUTES.filter((id) => id !== 'jeux-de-lettres');

/** Les familles proposées avant le retrait de « Pour les petits », hors celle-ci. */
const FAMILLES_D_AVANT = [
  'a-la-maison',
  'nature-et-animaux',
  'a-table',
  'fetes-et-noel',
  'loisirs-et-culture',
  'voyages',
  'jeux-de-lettres',
];

describe('familles de thèmes mémorisées sur l’appareil', () => {
  it('coche toutes les familles sauf « Jeux de lettres » sur un appareil neuf', () => {
    assert.deepEqual(lireFamillesCochees(creerStockageEnMemoire()), PAR_DEFAUT);
  });

  it('ne décoche rien sur un appareil qui a déjà joué sans toucher aux familles', () => {
    for (const cle of [CLE_REGLAGES_BOMBE, CLE_THEMES_JOUES_BOMBE]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(cle, cle === CLE_REGLAGES_BOMBE ? { manches: 3 } : ['Un légume']);

      assert.deepEqual(lireFamillesCochees(stockage), TOUTES, cle);
    }
  });

  it('garde les familles par défaut d’un appareil neuf une fois sa première partie lancée', () => {
    const stockage = creerStockageEnMemoire();
    fixerLesFamilles(stockage);
    stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3 });

    assert.deepEqual(lireFamillesCochees(stockage), PAR_DEFAUT);
  });

  it('laisse recocher « Jeux de lettres »', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(stockage, TOUTES);
    fixerLesFamilles(stockage);

    assert.deepEqual(lireFamillesCochees(stockage), TOUTES);
  });

  it('relit le choix enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(stockage, ['voyages']);

    assert.deepEqual(lireFamillesCochees(stockage), ['voyages']);
  });

  it('relit tel quel un choix qui ne garde que les familles arrivées avec le retrait', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(stockage, ['souvenirs', 'travail-et-quotidien']);

    assert.deepEqual(lireFamillesCochees(stockage), ['souvenirs', 'travail-et-quotidien']);
  });

  it('revient aux familles par défaut sur un appareil qui ne gardait que « Pour les petits »', () => {
    const stockage = creerStockageEnMemoire();
    // Ce que l'appareil enregistrait alors : toutes les autres familles, décochées.
    stockage.ecrire(CLE_FAMILLES_ECARTEES_BOMBE, FAMILLES_D_AVANT);

    assert.deepEqual(lireFamillesCochees(stockage), TOUTES);
  });

  it('garde les autres familles d’un ancien choix qui comptait aussi « Pour les petits »', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(
      CLE_FAMILLES_ECARTEES_BOMBE,
      FAMILLES_D_AVANT.filter((id) => id !== 'voyages'),
    );

    assert.deepEqual(lireFamillesCochees(stockage), [
      'voyages',
      'souvenirs',
      'travail-et-quotidien',
    ]);
  });

  it('se souvient qu’aucune famille n’est cochée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(stockage, []);

    assert.deepEqual(lireFamillesCochees(stockage), []);
  });

  it('ne garde que les familles décochées : une famille ajoutée plus tard arrive cochée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(
      stockage,
      TOUTES.filter((id) => id !== 'voyages'),
    );

    // « Pour les petits », retirée, reste notée parmi les écartées : c'est ce qui distingue ce choix
    // d'un ancien appareil qui ne gardait qu'elle.
    assert.deepEqual(stockage.lire<unknown>(CLE_FAMILLES_ECARTEES_BOMBE, null, Array.isArray), [
      'voyages',
      'pour-les-petits',
    ]);
  });

  it('ignore une valeur abîmée et revient aux familles par défaut', () => {
    for (const valeur of [null, 'voyages', [3], { voyages: true }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_FAMILLES_ECARTEES_BOMBE, valeur);

      assert.deepEqual(lireFamillesCochees(stockage), PAR_DEFAUT, JSON.stringify(valeur));
    }
  });
});

describe('« Thèmes de la famille » parmi les familles cochées', () => {
  const avecThemes = (themes: unknown = ['Une manie de tonton Gérard']) => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, themes);
    return stockage;
  };

  it('est décochée par défaut, même avec des thèmes', () => {
    assert.deepEqual(lireFamillesCochees(avecThemes()), PAR_DEFAUT);
  });

  it('se coche, en tête des familles, et le reste', () => {
    const stockage = avecThemes();
    enregistrerFamillesCochees(stockage, [ID_FAMILLE_THEMES, 'voyages']);

    assert.deepEqual(lireFamillesCochees(stockage), [ID_FAMILLE_THEMES, 'voyages']);
  });

  it('se décoche sans toucher aux autres familles', () => {
    const stockage = avecThemes();
    enregistrerFamillesCochees(stockage, [ID_FAMILLE_THEMES, 'voyages']);
    enregistrerFamillesCochees(stockage, ['voyages']);

    assert.deepEqual(lireFamillesCochees(stockage), ['voyages']);
  });

  it('ne compte pas tant qu’elle est vide, même cochée : rien ne se lance sans thème', () => {
    for (const themes of [[], 'cassé']) {
      const stockage = avecThemes(themes);
      enregistrerFamillesCochees(stockage, [ID_FAMILLE_THEMES]);

      assert.deepEqual(lireFamillesCochees(stockage), [], JSON.stringify(themes));
    }
  });

  it('n’arrive pas cochée sur un appareil qui a déjà joué', () => {
    const stockage = avecThemes();
    stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3 });

    assert.deepEqual(lireFamillesCochees(stockage), TOUTES);
  });
});
