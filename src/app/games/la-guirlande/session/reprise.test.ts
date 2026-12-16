import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demarrer, jouerJusquALaFin, jusquALErreurDAlice } from './aides-test';
import { partieAReprendre } from './reprise';

describe('partieAReprendre', () => {
  it('propose une partie arrêtée en chemin', () => {
    assert.equal(partieAReprendre(demarrer()), true);
    assert.equal(partieAReprendre(jusquALErreurDAlice()), true);
    assert.equal(partieAReprendre({ etape: { phase: 'jeu' } }), true);
  });

  it('ne propose ni une partie finie, ni ce qui n’est pas une partie', () => {
    assert.equal(partieAReprendre(jouerJusquALaFin(demarrer())), false);
    for (const valeur of [null, undefined, 'jeu', {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });
});
