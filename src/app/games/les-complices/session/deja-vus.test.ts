import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { prenoms } from '../domaine/aides-test';
import { configurationRetenue } from './configuration-retenue';
import { CLE_DEJA_VUS_COMPLICES } from './cles';
import { lireDejaVus, retenir } from './deja-vus';

describe('ce que l’appareil a déjà montré', () => {
  const lettres = (texte: string): string[] => [...texte];

  it('est vide sur un appareil neuf, ou si la valeur est illisible', () => {
    for (const abime of [
      null,
      'zoo',
      { alibis: 'au zoo' },
      { alibis: [1], questions: [] },
      { alibis: [], questions: [], relances: 3 },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_DEJA_VUS_COMPLICES, abime);
      assert.deepEqual(lireDejaVus(stockage), { alibis: [], questions: [], relances: [] });
    }
  });

  it('garde ce qu’a retenu un appareil d’avant la liste du troisième mot', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_DEJA_VUS_COMPLICES, { alibis: ['a'], questions: ['q'] });
    assert.deepEqual(lireDejaVus(stockage), { alibis: ['a'], questions: ['q'], relances: [] });
  });

  it('s’allonge à chaque partie, sans doublon, le troisième mot à part', () => {
    const stockage = creerStockageEnMemoire();
    const listes = {
      alibis: lettres('abcd'),
      questions: lettres('qrstu'),
      relances: lettres('xyz'),
    };
    retenir(stockage, listes, { alibis: ['a', 'b', 'a'], questions: ['q', 'r', 'x'] });
    retenir(stockage, listes, { alibis: ['b', 'c'], questions: ['r', 's', 'y'] });
    assert.deepEqual(lireDejaVus(stockage), {
      alibis: ['a', 'b', 'c'],
      questions: ['q', 'r', 's'],
      relances: ['x', 'y'],
    });
  });

  it('repart de la dernière partie une fois toute une liste passée', () => {
    const stockage = creerStockageEnMemoire();
    const listes = { alibis: lettres('abc'), questions: lettres('qrstu'), relances: lettres('xy') };
    retenir(stockage, listes, { alibis: ['a', 'b'], questions: ['q', 'r', 'x'] });
    retenir(stockage, listes, { alibis: ['b', 'c'], questions: ['s', 't', 'y'] });
    assert.deepEqual(lireDejaVus(stockage), {
      alibis: ['b', 'c'],
      questions: ['q', 'r', 's', 't'],
      relances: ['y'],
    });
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
