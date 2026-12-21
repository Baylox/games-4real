import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_FAMILLES_ECARTEES_BOMBE } from './cles';
import { FAMILLES_BOMBE } from './donnees';
import { enregistrerFamillesCochees, lireFamillesCochees } from './familles-choisies';

const TOUTES = FAMILLES_BOMBE.map((famille) => famille.id);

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
  it('coche toutes les familles sur un appareil neuf', () => {
    assert.deepEqual(lireFamillesCochees(creerStockageEnMemoire()), TOUTES);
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

  it('ignore une valeur abîmée et coche tout', () => {
    for (const valeur of [null, 'voyages', [3], { voyages: true }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_FAMILLES_ECARTEES_BOMBE, valeur);

      assert.deepEqual(lireFamillesCochees(stockage), TOUTES, JSON.stringify(valeur));
    }
  });
});
