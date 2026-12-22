import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  DISCUSSION_PAR_DEFAUT,
  DISCUSSIONS_POSSIBLES,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  validerConfiguration,
} from './configuration';
import type { DureeDeDiscussion } from './types';

describe('configuration des Faussaires', () => {
  it('accepte de 6 à 10 joueurs', () => {
    assert.equal(JOUEURS_MINIMUM, 6);
    assert.equal(JOUEURS_MAXIMUM, 10);
    for (let nombre = 6; nombre <= 10; nombre++) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ prenoms: prenoms(nombre) })));
    }
  });

  it('refuse 5 joueurs et 11 joueurs', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(5) })),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(11) })),
      erreurDeCode('TROP_DE_JOUEURS'),
    );
  });

  it('refuse un prénom vide ou en double, sans tenir compte de la casse', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: [...prenoms(5), ' '] })),
      erreurDeCode('PRENOM_VIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: [...prenoms(5), 'alice '] })),
      erreurDeCode('PRENOM_EN_DOUBLE'),
    );
  });

  it('propose des débats de 3, 4 ou 5 minutes, 4 par défaut, et refuse le reste', () => {
    assert.deepEqual(DISCUSSIONS_POSSIBLES, [3, 4, 5]);
    assert.equal(DISCUSSION_PAR_DEFAUT, 4);
    assert.throws(
      () => validerConfiguration(configuration({ discussion: 12 as DureeDeDiscussion })),
      erreurDeCode('DISCUSSION_INVALIDE'),
    );
  });
});
