import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../stockage/stockage';
import { CLE_SONS, enregistrerSons, lireSons } from './sons';

describe('réglage des sons', () => {
  it('est activé tant que rien n’est enregistré', () => {
    assert.equal(lireSons(creerStockageEnMemoire()), true);
  });

  it('relit le réglage enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerSons(stockage, false);
    assert.equal(lireSons(stockage), false);
    enregistrerSons(stockage, true);
    assert.equal(lireSons(stockage), true);
  });

  it('ignore une valeur inconnue ou abîmée dans le stockage', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of ['non', 0, null, { actifs: false }]) {
      stockage.ecrire(CLE_SONS, valeur);
      assert.equal(lireSons(stockage), true, JSON.stringify(valeur));
    }
  });

  it('ne partage pas sa clé avec le réglage des vibrations', () => {
    assert.equal(CLE_SONS, 'preferences:sons');
  });
});
