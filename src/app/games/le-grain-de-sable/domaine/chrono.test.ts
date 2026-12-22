import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  cibleDeLaManche,
  dureeDeLEssai,
  ECART_MAXIMUM,
  ecartDUnEssai,
  estUnGrain,
  mancheEstPropre,
} from './chrono';

describe('la cible', () => {
  it('s’éloigne à chaque manche : 8, 12 puis 16 secondes', () => {
    assert.deepEqual([1, 2, 3].map(cibleDeLaManche), [8, 12, 16]);
  });
});

describe('la durée d’un essai', () => {
  it('ne dépend que de la cible : trois secondes de plus qu’elle', () => {
    assert.equal(dureeDeLEssai(8), 11_000);
    assert.equal(dureeDeLEssai(16), 19_000);
  });
});

describe('l’écart d’un essai', () => {
  it('s’arrondit à la demi-seconde la plus proche, en avance comme en retard', () => {
    assert.equal(ecartDUnEssai(8_000, 8), 0);
    assert.equal(ecartDUnEssai(8_240, 8), 0);
    assert.equal(ecartDUnEssai(7_760, 8), 0);
    assert.equal(ecartDUnEssai(8_250, 8), 1);
    assert.equal(ecartDUnEssai(7_400, 8), 1);
    assert.equal(ecartDUnEssai(9_900, 8), 4);
  });

  it('ne dépasse jamais trois secondes', () => {
    assert.equal(ecartDUnEssai(0, 8), ECART_MAXIMUM);
    assert.equal(ecartDUnEssai(600_000, 8), ECART_MAXIMUM);
    assert.equal(ECART_MAXIMUM, 6);
  });

  it('pose un grain de sable à partir de deux secondes', () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(estUnGrain), [
      false,
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
  });
});

describe('une manche propre', () => {
  it('n’a aucun grain de sable', () => {
    assert.equal(mancheEstPropre([0, 1, 3, 2]), true);
    assert.equal(mancheEstPropre([0, 1, 4, 2]), false);
  });
});
