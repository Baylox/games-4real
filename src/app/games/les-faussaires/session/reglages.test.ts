import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { configuration, prenoms } from '../domaine/aides-test';
import { CLE_REGLAGES_FAUSSAIRES } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

describe('réglages retenus des Faussaires', () => {
  it('propose 4 minutes de débat sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire(), 6), { discussion: 4 });
  });

  it('propose 3 minutes à une petite table, sauf durée déjà retenue', () => {
    const stockage = creerStockageEnMemoire();
    assert.deepEqual(lireReglages(stockage, 5), { discussion: 3 });
    enregistrerReglages(stockage, configuration({ discussion: 5 }));
    assert.deepEqual(lireReglages(stockage, 5), { discussion: 5 });
  });

  it('retient la durée du débat, pas les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, configuration({ discussion: 5 }));

    assert.deepEqual(lireReglages(stockage, 6), { discussion: 5 });
    assert.deepEqual(configurationRetenue(stockage, prenoms(7)), {
      prenoms: prenoms(7),
      discussion: 5,
    });
  });

  it('revient à la valeur par défaut si la valeur retenue est illisible', () => {
    for (const abime of [null, [], 'quatre', { discussion: 45 }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_FAUSSAIRES, abime);
      assert.deepEqual(lireReglages(stockage, 6), { discussion: 4 });
    }
  });

  it('ne propose rien si les joueurs présents ne permettent pas le jeu', () => {
    assert.equal(configurationRetenue(creerStockageEnMemoire(), prenoms(3)), null);
    assert.equal(configurationRetenue(creerStockageEnMemoire(), prenoms(11)), null);
  });
});
