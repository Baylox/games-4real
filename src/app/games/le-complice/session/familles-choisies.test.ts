import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_FAMILLES_ECARTEES_COMPLICE } from './cles';
import { FAMILLES_COMPLICE } from './donnees';
import { enregistrerFamillesCochees, lireFamillesCochees } from './familles-choisies';

const TOUTES = FAMILLES_COMPLICE.map((famille) => famille.id);

describe('familles de questions mémorisées sur l’appareil', () => {
  it('coche toutes les familles sur un appareil neuf', () => {
    assert.deepEqual(lireFamillesCochees(creerStockageEnMemoire()), TOUTES);
  });

  it('relit le choix enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(stockage, ['geographie']);

    assert.deepEqual(lireFamillesCochees(stockage), ['geographie']);
  });

  it('se souvient qu’aucune famille n’est cochée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(stockage, []);

    assert.deepEqual(lireFamillesCochees(stockage), []);
  });

  it('ne garde que les familles décochées : une famille ajoutée plus tard arrive cochée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerFamillesCochees(stockage, ['geographie']);

    assert.deepEqual(
      stockage.lire<unknown>(CLE_FAMILLES_ECARTEES_COMPLICE, null, Array.isArray),
      TOUTES.filter((id) => id !== 'geographie'),
    );
  });

  it('revient aux familles par défaut sur un appareil qui ne gardait que « Pour les petits »', () => {
    const stockage = creerStockageEnMemoire();
    // Ce que retenait l'appareil quand seule l'ancienne famille « Pour les petits » était cochée.
    stockage.ecrire(CLE_FAMILLES_ECARTEES_COMPLICE, ['pour-tout-le-monde']);

    assert.deepEqual(lireFamillesCochees(stockage), TOUTES);
  });

  it('coche toutes les familles sur un appareil qui avait écarté « Pour les petits »', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_FAMILLES_ECARTEES_COMPLICE, ['pour-les-petits']);

    assert.deepEqual(lireFamillesCochees(stockage), TOUTES);
  });

  it('ignore une valeur abîmée et coche tout', () => {
    for (const valeur of [null, 'geographie', [3], { geographie: true }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_FAMILLES_ECARTEES_COMPLICE, valeur);

      assert.deepEqual(lireFamillesCochees(stockage), TOUTES, JSON.stringify(valeur));
    }
  });
});
