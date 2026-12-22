import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DELAI_ENTRE_DEUX_TOUCHERS, toucherTropRapproche } from './toucher';

describe('anti double toucher', () => {
  const ARRIVEE = 1_700_000_000_000;

  it('laisse une demi-seconde après l’arrivée d’un écran', () => {
    assert.equal(DELAI_ENTRE_DEUX_TOUCHERS, 500);
  });

  it('ignore un toucher dans la demi-seconde qui suit l’arrivée de l’écran', () => {
    for (const ecart of [0, 1, 250, 499]) {
      assert.equal(toucherTropRapproche(ARRIVEE, ARRIVEE + ecart), true, String(ecart));
    }
  });

  it('accepte un toucher une demi-seconde plus tard, ou davantage', () => {
    for (const ecart of [500, 501, 3_600_000]) {
      assert.equal(toucherTropRapproche(ARRIVEE, ARRIVEE + ecart), false, String(ecart));
    }
  });

  it('ne bloque pas la partie si l’horloge de l’appareil a reculé', () => {
    assert.equal(toucherTropRapproche(ARRIVEE, ARRIVEE - 1), false);
  });
});
