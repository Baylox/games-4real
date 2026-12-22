import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  discussionParDefaut,
  DISCUSSIONS_POSSIBLES,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  validerConfiguration,
} from './configuration';
import type { DureeDeDiscussion } from './types';

describe('configuration des Faussaires', () => {
  it('accepte de 4 à 10 joueurs', () => {
    assert.equal(JOUEURS_MINIMUM, 4);
    assert.equal(JOUEURS_MAXIMUM, 10);
    for (let nombre = 4; nombre <= 10; nombre++) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ prenoms: prenoms(nombre) })));
    }
  });

  it('refuse 3 joueurs et 11 joueurs', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(3) })),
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

  it('propose des débats de 3, 4 ou 5 minutes, et refuse le reste', () => {
    assert.deepEqual(DISCUSSIONS_POSSIBLES, [3, 4, 5]);
    assert.throws(
      () => validerConfiguration(configuration({ discussion: 12 as DureeDeDiscussion })),
      erreurDeCode('DISCUSSION_INVALIDE'),
    );
  });

  it('propose d’abord 3 minutes à une petite table, 4 à partir de 6 joueurs', () => {
    assert.deepEqual([4, 5, 6, 10].map(discussionParDefaut), [3, 3, 4, 4]);
  });
});
