import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demarrer, jouerJusquALaFin, mancheDeLExemple } from './aides-test';
import { partieAReprendre } from './reprise';

describe('partieAReprendre', () => {
  it('propose une partie arrêtée en chemin', () => {
    assert.equal(partieAReprendre(demarrer()), true);
    assert.equal(partieAReprendre(mancheDeLExemple()), true);
    assert.equal(partieAReprendre({ etape: { phase: 'chrono' } }), true);
  });

  it('ne propose ni une partie finie, ni ce qui n’est pas une partie', () => {
    assert.equal(partieAReprendre(jouerJusquALaFin(demarrer())), false);
    for (const valeur of [null, undefined, 'chrono', {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });
});
