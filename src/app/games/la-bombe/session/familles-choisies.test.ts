import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_FAMILLES_ECARTEES_BOMBE } from './cles';
import { FAMILLES_BOMBE } from './donnees';
import { enregistrerFamillesCochees, lireFamillesCochees } from './familles-choisies';

const TOUTES = FAMILLES_BOMBE.map((famille) => famille.id);

describe('familles de thèmes mémorisées sur l’appareil', () => {
  it('coche toutes les familles sur un appareil neuf', () => {
    assert.deepEqual(lireFamillesCochees(creerStockageEnMemoire()), TOUTES);
  });

  it('relit le choix enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(stockage, ['pour-les-petits']);

    assert.deepEqual(lireFamillesCochees(stockage), ['pour-les-petits']);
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

    assert.deepEqual(
      stockage.lire(CLE_FAMILLES_ECARTEES_BOMBE, null, (v): v is unknown => true),
      ['voyages'],
    );
  });

  it('ignore une valeur abîmée et coche tout', () => {
    for (const valeur of [null, 'voyages', [3], { voyages: true }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_FAMILLES_ECARTEES_BOMBE, valeur);

      assert.deepEqual(lireFamillesCochees(stockage), TOUTES, JSON.stringify(valeur));
    }
  });
});
