import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  estNombreDeManches,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
  validerConfiguration,
} from './configuration';

describe('configuration de De 1 à 10', () => {
  it('se joue de 3 à 10 joueurs : il n’y a que dix numéros', () => {
    assert.equal(JOUEURS_MINIMUM, 3);
    assert.equal(JOUEURS_MAXIMUM, 10);
  });

  it('propose 3 ou 5 manches, 3 par défaut', () => {
    assert.deepEqual(MANCHES_POSSIBLES, [3, 5]);
    assert.equal(MANCHES_PAR_DEFAUT, 3);
  });

  it('reconnaît ses nombres de manches et refuse le reste', () => {
    for (const manches of MANCHES_POSSIBLES) {
      assert.equal(estNombreDeManches(manches), true, String(manches));
    }
    for (const autre of [0, 1, 4, 10, 3.5, '3', true, null, undefined]) {
      assert.equal(estNombreDeManches(autre), false, String(autre));
    }
  });

  it('accepte de 3 à 10 joueurs, pour chaque nombre de manches', () => {
    for (let nombre = JOUEURS_MINIMUM; nombre <= JOUEURS_MAXIMUM; nombre++) {
      for (const manches of MANCHES_POSSIBLES) {
        assert.doesNotThrow(() =>
          validerConfiguration(configuration({ prenoms: prenoms(nombre), manches })),
        );
      }
    }
  });

  it('refuse moins de 3 joueurs', () => {
    for (const nombre of [0, 1, 2]) {
      assert.throws(
        () => validerConfiguration(configuration({ prenoms: prenoms(nombre) })),
        erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
      );
    }
  });

  it('refuse plus de 10 joueurs', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(11) })),
      erreurDeCode('TROP_DE_JOUEURS'),
    );
  });

  it('refuse un prénom vide ou en double, sans tenir compte de la casse', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Alice', '  ', 'Chloé'] })),
      erreurDeCode('PRENOM_VIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Alice', 'Bruno', 'alice '] })),
      erreurDeCode('PRENOM_EN_DOUBLE'),
    );
  });

  it('refuse un nombre de manches qui n’est pas proposé', () => {
    assert.throws(
      () => validerConfiguration(configuration({ manches: 10 as never })),
      erreurDeCode('NOMBRE_DE_MANCHES_INVALIDE'),
    );
  });
});
