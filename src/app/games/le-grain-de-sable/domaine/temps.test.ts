import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DUREE_VISIBLE_EN_MS, mesurer } from './temps';

describe('le chrono', () => {
  const DEPART = 123_456.789;

  it('reste visible 3 secondes après le départ', () => {
    assert.equal(DUREE_VISIBLE_EN_MS, 3_000);
  });

  it('mesure le temps de l’essai au centième de seconde, arrondi au plus près', () => {
    assert.equal(mesurer(DEPART, DEPART + 9_620), 962);
    assert.equal(mesurer(DEPART, DEPART + 10_414), 1_041);
    assert.equal(mesurer(DEPART, DEPART + 10_076), 1_008);
    assert.equal(mesurer(DEPART, DEPART + 4), 0);
  });

  it('ne rend jamais un temps négatif, même si l’horloge a reculé', () => {
    assert.equal(mesurer(DEPART, DEPART - 500), 0);
  });
});
