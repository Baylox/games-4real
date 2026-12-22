import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { configuration, prenoms } from '../domaine/aides-test';
import { CLE_REGLAGES_FILOUS } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

describe('les réglages retenus', () => {
  it('se joue en 2 manches réussies sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), { objectif: 2 });
  });

  it('retient l’objectif, pas les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, configuration({ objectif: 3 }));
    assert.deepEqual(lireReglages(stockage), { objectif: 3 });
    assert.deepEqual(configurationRetenue(stockage, prenoms(5)), {
      prenoms: prenoms(5),
      objectif: 3,
    });
  });

  it('écarte une valeur illisible', () => {
    for (const valeur of [{ objectif: 12 }, { objectif: '3' }, [], 'x', null]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_FILOUS, valeur);
      assert.deepEqual(lireReglages(stockage), { objectif: 2 });
    }
  });

  it('ne propose rien quand les joueurs présents ne permettent pas le jeu', () => {
    const stockage = creerStockageEnMemoire();
    assert.equal(configurationRetenue(stockage, prenoms(2)), null);
    assert.equal(configurationRetenue(stockage, prenoms(6)), null);
  });
});
