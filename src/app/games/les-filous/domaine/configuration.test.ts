import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  estObjectif,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  OBJECTIF_PAR_DEFAUT,
  validerConfiguration,
} from './configuration';
import type { Objectif } from './types';

describe('la configuration', () => {
  it('se joue de trois à cinq', () => {
    assert.deepEqual([JOUEURS_MINIMUM, JOUEURS_MAXIMUM], [3, 5]);
    for (const nombre of [3, 4, 5]) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ prenoms: prenoms(nombre) })));
    }
  });

  it('refuse trop peu ou trop de joueurs, un prénom vide ou en double', () => {
    const refus = (liste: string[], code: string): void => {
      assert.throws(
        () => validerConfiguration(configuration({ prenoms: liste })),
        erreurDeCode(code),
      );
    };
    refus(prenoms(2), 'PAS_ASSEZ_DE_JOUEURS');
    refus(prenoms(6), 'TROP_DE_JOUEURS');
    refus(['Alice', ' ', 'Bruno'], 'PRENOM_VIDE');
    refus(['Alice', 'Bruno', 'alice '], 'PRENOM_EN_DOUBLE');
  });

  it('se gagne en 2 ou 3 manches réussies, 2 par défaut', () => {
    assert.equal(OBJECTIF_PAR_DEFAUT, 2);
    assert.deepEqual([1, 2, 3, 4, '2', null].map(estObjectif), [
      false,
      true,
      true,
      false,
      false,
      false,
    ]);
    assert.throws(
      () => validerConfiguration(configuration({ objectif: 5 as unknown as Objectif })),
      erreurDeCode('OBJECTIF_INVALIDE'),
    );
  });
});
