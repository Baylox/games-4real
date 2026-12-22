import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DELAI_ENTRE_DEUX_TOUCHERS, toucherTropRapproche } from './toucher';

describe('anti double toucher', () => {
  const ECRAN = 1_700_000_000_000;

  it('laisse une demi-seconde après l’arrivée d’un écran', () => {
    assert.equal(DELAI_ENTRE_DEUX_TOUCHERS, 500);
  });

  it('ignore un toucher dans la demi-seconde qui suit l’arrivée de l’écran', () => {
    for (const ecart of [0, 1, 120, 499]) {
      assert.equal(toucherTropRapproche(ECRAN, ECRAN + ecart), true, String(ecart));
    }
  });

  it('accepte un toucher une demi-seconde plus tard, ou davantage', () => {
    for (const ecart of [500, 501, 2_000, 3_600_000]) {
      assert.equal(toucherTropRapproche(ECRAN, ECRAN + ecart), false, String(ecart));
    }
  });

  it('ne bloque pas la partie si l’horloge de l’appareil a reculé', () => {
    assert.equal(toucherTropRapproche(ECRAN, ECRAN - 1), false);
    assert.equal(toucherTropRapproche(ECRAN, ECRAN - 3_600_000), false);
  });
});
