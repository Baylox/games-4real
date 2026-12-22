import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { PRENOMS } from '../domaine/aides-test';
import { configurationRetenue } from './reglages';

describe('configurationRetenue', () => {
  it('reprend les joueurs présents : le jeu n’a pas d’autre réglage', () => {
    assert.deepEqual(configurationRetenue(creerStockageEnMemoire(), PRENOMS), {
      prenoms: PRENOMS,
    });
  });

  it('ne donne rien quand ces joueurs ne permettent pas le jeu', () => {
    assert.equal(configurationRetenue(creerStockageEnMemoire(), PRENOMS.slice(0, 3)), null);
  });
});
