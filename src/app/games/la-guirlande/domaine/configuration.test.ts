import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  estNombreDeManches,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
  guirlandeARejouer,
  papillotesParTour,
  validerConfiguration,
} from './configuration';

describe('configuration de La guirlande', () => {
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

  it('accroche une papillote par tour, deux avec « Deux papillotes à la fois »', () => {
    assert.equal(papillotesParTour(configuration()), 1);
    assert.equal(papillotesParTour(configuration({ deuxPapillotes: false })), 1);
    assert.equal(papillotesParTour(configuration({ deuxPapillotes: true })), 2);
  });

  it('fait rejouer la guirlande dans l’ordre, de la dernière à la première avec « À rebours »', () => {
    const guirlande = ['rouge', 'vert', 'bleu'] as const;
    assert.deepEqual(guirlandeARejouer(configuration(), guirlande), ['rouge', 'vert', 'bleu']);
    assert.deepEqual(guirlandeARejouer(configuration({ aRebours: false }), guirlande), [
      'rouge',
      'vert',
      'bleu',
    ]);
    assert.deepEqual(guirlandeARejouer(configuration({ aRebours: true }), guirlande), [
      'bleu',
      'vert',
      'rouge',
    ]);
    assert.deepEqual(guirlande, ['rouge', 'vert', 'bleu'], 'la guirlande elle-même ne bouge pas');
  });
});
