import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { configuration, prenoms } from '../domaine/aides-test';
import { CLE_REGLAGES_FAUSSAIRES } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

describe('réglages retenus des Faussaires', () => {
  it('propose 4 minutes de débat sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), { discussion: 4 });
  });

  it('retient la durée du débat, pas les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, configuration({ discussion: 5 }));

    assert.deepEqual(lireReglages(stockage), { discussion: 5 });
    assert.deepEqual(configurationRetenue(stockage, prenoms(7)), {
      prenoms: prenoms(7),
      discussion: 5,
    });
  });

  it('revient à la valeur par défaut si la valeur retenue est illisible', () => {
    for (const abime of [null, [], 'quatre', { discussion: 45 }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_FAUSSAIRES, abime);
      assert.deepEqual(lireReglages(stockage), { discussion: 4 });
    }
  });

  it('ne propose rien si les joueurs présents ne permettent pas le jeu', () => {
    assert.equal(configurationRetenue(creerStockageEnMemoire(), prenoms(5)), null);
    assert.equal(configurationRetenue(creerStockageEnMemoire(), prenoms(11)), null);
  });
});
