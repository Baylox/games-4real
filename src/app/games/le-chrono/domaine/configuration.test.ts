import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  estNombreDeManches,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
  estSerieDeCibles,
  SERIE_DE_CIBLES_PAR_DEFAUT,
  SERIES_DE_CIBLES,
  validerConfiguration,
} from './configuration';

describe('configuration de Le chrono à l’aveugle', () => {
  it('se joue de 2 à 12 joueurs', () => {
    assert.equal(JOUEURS_MINIMUM, 2);
    assert.equal(JOUEURS_MAXIMUM, 12);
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

  it('accepte de 2 à 12 joueurs, pour chaque nombre de manches', () => {
    for (let nombre = JOUEURS_MINIMUM; nombre <= JOUEURS_MAXIMUM; nombre++) {
      for (const manches of MANCHES_POSSIBLES) {
        assert.doesNotThrow(() =>
          validerConfiguration(configuration({ prenoms: prenoms(nombre), manches })),
        );
      }
    }
  });

  it('refuse moins de 2 joueurs', () => {
    for (const nombre of [0, 1]) {
      assert.throws(
        () => validerConfiguration(configuration({ prenoms: prenoms(nombre) })),
        erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
      );
    }
  });

  it('refuse plus de 12 joueurs', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(13) })),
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

  it('propose les cibles habituelles ou pour les petits, habituelles par défaut', () => {
    assert.deepEqual(SERIES_DE_CIBLES, ['habituelles', 'petits']);
    assert.equal(SERIE_DE_CIBLES_PAR_DEFAUT, 'habituelles');
  });

  it('reconnaît ses séries de cibles et refuse le reste', () => {
    for (const serie of SERIES_DE_CIBLES) {
      assert.equal(estSerieDeCibles(serie), true, serie);
    }
    for (const autre of ['grands', 'Petits', '', 6, null, undefined]) {
      assert.equal(estSerieDeCibles(autre), false, String(autre));
    }
  });

  it('accepte chaque série de cibles, et une configuration qui n’en donne pas', () => {
    for (const cibles of [...SERIES_DE_CIBLES, undefined]) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ cibles })));
    }
  });

  it('refuse une série de cibles qui n’est pas proposée', () => {
    assert.throws(
      () => validerConfiguration(configuration({ cibles: 'grands' as never })),
      erreurDeCode('SERIE_DE_CIBLES_INVALIDE'),
    );
  });
});
