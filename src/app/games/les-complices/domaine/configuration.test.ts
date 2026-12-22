import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM, validerConfiguration } from './configuration';

describe('configuration des Complices', () => {
  it('se joue de 4 à 10', () => {
    assert.equal(JOUEURS_MINIMUM, 4);
    assert.equal(JOUEURS_MAXIMUM, 10);
    for (let nombre = 4; nombre <= 10; nombre++) {
      assert.doesNotThrow(() => validerConfiguration({ prenoms: prenoms(nombre) }));
    }
  });

  it('refuse une tablée trop petite ou trop grande', () => {
    assert.throws(
      () => validerConfiguration({ prenoms: prenoms(3) }),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
    assert.throws(
      () => validerConfiguration({ prenoms: prenoms(11) }),
      erreurDeCode('TROP_DE_JOUEURS'),
    );
  });

  it('refuse un prénom vide ou en double', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Alice', ' ', 'Chloé', 'David'] })),
      erreurDeCode('PRENOM_VIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Alice', 'alice ', 'Chloé', 'David'] })),
      erreurDeCode('PRENOM_EN_DOUBLE'),
    );
  });
});
