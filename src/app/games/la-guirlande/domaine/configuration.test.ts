import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  configurationDeRevanche,
  estNombreDeTours,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  TOURS_PAR_DEFAUT,
  TOURS_POSSIBLES,
  guirlandeARejouer,
  nombreDeManches,
  papillotesParTour,
  validerConfiguration,
} from './configuration';
import { joueurQuiOuvre } from './tablee';

describe('configuration de La guirlande', () => {
  it('se joue de 2 à 12 joueurs', () => {
    assert.equal(JOUEURS_MINIMUM, 2);
    assert.equal(JOUEURS_MAXIMUM, 12);
  });

  it('propose 1 ou 2 tours de table, 1 par défaut', () => {
    assert.deepEqual(TOURS_POSSIBLES, [1, 2]);
    assert.equal(TOURS_PAR_DEFAUT, 1);
  });

  it('reconnaît ses nombres de tours et refuse le reste', () => {
    for (const tours of TOURS_POSSIBLES) {
      assert.equal(estNombreDeTours(tours), true, String(tours));
    }
    for (const autre of [0, 3, 5, 1.5, '1', true, null, undefined]) {
      assert.equal(estNombreDeTours(autre), false, String(autre));
    }
  });

  it('compte autant de manches que de joueurs par tour de table', () => {
    assert.equal(nombreDeManches(configuration({ prenoms: prenoms(4), tours: 1 })), 4);
    assert.equal(nombreDeManches(configuration({ prenoms: prenoms(4), tours: 2 })), 8);
    assert.equal(nombreDeManches(configuration({ prenoms: prenoms(2), tours: 2 })), 4);
    assert.equal(nombreDeManches(configuration({ prenoms: prenoms(12), tours: 1 })), 12);
  });

  it('fait ouvrir autant de manches à chacun, quel que soit le nombre de joueurs', () => {
    for (let nombre = JOUEURS_MINIMUM; nombre <= JOUEURS_MAXIMUM; nombre++) {
      for (const tours of TOURS_POSSIBLES) {
        const manches = nombreDeManches(configuration({ prenoms: prenoms(nombre), tours }));
        const ouvertures = Array.from({ length: nombre }, () => 0);
        for (let manche = 1; manche <= manches; manche++) {
          ouvertures[joueurQuiOuvre(manche, nombre)]++;
        }
        assert.deepEqual(
          ouvertures,
          Array.from({ length: nombre }, () => tours),
          `${nombre} joueurs, ${tours} tour(s)`,
        );
      }
    }
  });

  it('accepte de 2 à 12 joueurs, pour chaque nombre de tours', () => {
    for (let nombre = JOUEURS_MINIMUM; nombre <= JOUEURS_MAXIMUM; nombre++) {
      for (const tours of TOURS_POSSIBLES) {
        assert.doesNotThrow(() =>
          validerConfiguration(configuration({ prenoms: prenoms(nombre), tours })),
        );
      }
    }
  });

  it('garde les 3 ou 5 manches d’une partie enregistrée avant les tours de table', () => {
    for (const manches of [3, 5] as const) {
      const ancienne = configuration({ prenoms: prenoms(4), tours: undefined, manches });
      assert.doesNotThrow(() => validerConfiguration(ancienne));
      assert.equal(nombreDeManches(ancienne), manches);
    }
  });

  it('fait jouer la revanche d’une ancienne partie en 1 tour de table', () => {
    const ancienne = configuration({
      prenoms: prenoms(4),
      tours: undefined,
      manches: 5,
      aRebours: true,
    });
    assert.deepEqual(configurationDeRevanche(ancienne), {
      prenoms: prenoms(4),
      tours: 1,
      aRebours: true,
    });
    const recente = configuration({ tours: 2, deuxPapillotes: true });
    assert.deepEqual(configurationDeRevanche(recente), recente);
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

  it('refuse un nombre de tours qui n’est pas proposé, ou à la fois des tours et des manches', () => {
    for (const surcharge of [
      { tours: 3 as never },
      { tours: undefined },
      { tours: undefined, manches: 4 as never },
      { tours: 1 as const, manches: 3 as const },
    ]) {
      assert.throws(
        () => validerConfiguration(configuration(surcharge)),
        erreurDeCode('NOMBRE_DE_TOURS_INVALIDE'),
        JSON.stringify(surcharge),
      );
    }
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
