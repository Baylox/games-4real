import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DELAI_ENTRE_DEUX_TOUCHERS, toucherTropRapproche } from './toucher';

describe('le double toucher', () => {
  it('ignore un toucher moins d’une demi-seconde après le lancer', () => {
    assert.equal(DELAI_ENTRE_DEUX_TOUCHERS, 500);
    for (const ecart of [0, 1, 499]) {
      assert.equal(toucherTropRapproche(10_000, 10_000 + ecart), true, String(ecart));
    }
  });

  it('accepte un toucher une demi-seconde après, ou si l’horloge a reculé', () => {
    for (const ecart of [500, 501, 3_600_000]) {
      assert.equal(toucherTropRapproche(10_000, 10_000 + ecart), false, String(ecart));
    }
    assert.equal(toucherTropRapproche(10_000, 9_000), false);
  });
});
