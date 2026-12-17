import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SuiviDesBips } from './bips';

describe('les bips des 10 dernières secondes', () => {
  it('ne bipent pas au-dessus de 10 secondes', () => {
    const bips = new SuiviDesBips();

    assert.equal(bips.aBiper(1, 10_000), false);
    assert.equal(bips.aBiper(1, 60_000), false);
  });

  it('bipent une seule fois par seconde, si souvent que la pendule se redessine', () => {
    const bips = new SuiviDesBips();

    assert.equal(bips.aBiper(1, 9_900), true);
    assert.equal(bips.aBiper(1, 9_500), false);
    assert.equal(bips.aBiper(1, 9_001), false);
    assert.equal(bips.aBiper(1, 9_000), true);
    assert.equal(bips.aBiper(1, 8_900), false);
  });

  it('ne rebipent pas dans la même seconde après « Pause » puis « Reprendre »', () => {
    const bips = new SuiviDesBips();
    bips.aBiper(1, 9_500);

    assert.equal(bips.aBiper(1, 9_400), false);
  });

  it('repartent à chaque changement de tour, chaque joueur pour son compte', () => {
    const bips = new SuiviDesBips();
    assert.equal(bips.aBiper(1, 5_500), true);

    assert.equal(bips.aBiper(0, 5_500), true);
    assert.equal(bips.aBiper(1, 5_400), true);
  });

  it('repartent de zéro une fois réarmés, pour une revanche', () => {
    const bips = new SuiviDesBips();
    bips.aBiper(0, 5_500);
    bips.rearmer();

    assert.equal(bips.aBiper(0, 5_400), true);
  });

  it('se taisent une fois le temps tombé', () => {
    assert.equal(new SuiviDesBips().aBiper(0, 0), false);
  });
});
