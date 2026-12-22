import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { prenoms } from '../domaine/aides-test';
import { configurationRetenue } from './configuration-retenue';
import { CLE_DEJA_VUS_COMPLICES } from './cles';
import { lireDejaVus, retenir } from './deja-vus';

describe('ce que l’appareil a déjà montré', () => {
  it('est vide sur un appareil neuf, ou si la valeur est illisible', () => {
    for (const abime of [null, 'zoo', { alibis: 'au zoo' }, { alibis: [1], questions: [] }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_DEJA_VUS_COMPLICES, abime);
      assert.deepEqual(lireDejaVus(stockage), { alibis: [], questions: [] });
    }
  });

  it('s’allonge à chaque partie, sans doublon', () => {
    const stockage = creerStockageEnMemoire();
    const listes = { alibis: ['a', 'b', 'c', 'd'], questions: ['q', 'r', 's'] };
    retenir(stockage, listes, { alibis: ['a', 'b', 'a'], questions: ['q'] });
    retenir(stockage, listes, { alibis: ['b', 'c'], questions: ['r'] });
    assert.deepEqual(lireDejaVus(stockage), { alibis: ['a', 'b', 'c'], questions: ['q', 'r'] });
  });

  it('repart de la dernière partie une fois toute la liste passée', () => {
    const stockage = creerStockageEnMemoire();
    const listes = { alibis: ['a', 'b', 'c'], questions: ['q', 'r', 's'] };
    retenir(stockage, listes, { alibis: ['a', 'b'], questions: ['q'] });
    retenir(stockage, listes, { alibis: ['b', 'c'], questions: ['r'] });
    assert.deepEqual(lireDejaVus(stockage), { alibis: ['b', 'c'], questions: ['q', 'r'] });
  });
});

describe('la configuration d’une nouvelle partie', () => {
  it('ne tient qu’aux joueurs présents', () => {
    const stockage = creerStockageEnMemoire();
    assert.deepEqual(configurationRetenue(stockage, prenoms(4)), { prenoms: prenoms(4) });
    assert.equal(configurationRetenue(stockage, prenoms(3)), null);
    assert.equal(configurationRetenue(stockage, prenoms(11)), null);
  });
});
