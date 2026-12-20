import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  compliceDemasqueRuineDe,
  estNombreDeManches,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
  validerConfiguration,
} from './configuration';

describe('configuration du Complice', () => {
  it('se joue de 4 à 10 joueurs', () => {
    assert.equal(JOUEURS_MINIMUM, 4);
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

  it('accepte de 4 à 10 joueurs, pour chaque nombre de manches', () => {
    for (let nombre = JOUEURS_MINIMUM; nombre <= JOUEURS_MAXIMUM; nombre++) {
      for (const manches of MANCHES_POSSIBLES) {
        assert.doesNotThrow(() =>
          validerConfiguration(configuration({ prenoms: prenoms(nombre), manches })),
        );
      }
    }
  });

  it('refuse moins de 4 joueurs', () => {
    for (const nombre of [0, 1, 2, 3]) {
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
      () => validerConfiguration(configuration({ prenoms: ['Alice', '  ', 'Chloé', 'David'] })),
      erreurDeCode('PRENOM_VIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Alice', 'Bruno', 'alice ', 'David'] })),
      erreurDeCode('PRENOM_EN_DOUBLE'),
    );
  });

  it('accepte une configuration sans familles, comme celles enregistrées avant leur arrivée', () => {
    assert.doesNotThrow(() => validerConfiguration(configuration()));
  });

  it('accepte une ou plusieurs familles de questions cochées', () => {
    for (const familles of [['pour-les-petits'], ['pour-tout-le-monde', 'pour-les-petits']]) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ familles })));
    }
  });

  it('refuse de lancer la partie sans aucune famille de questions cochée', () => {
    assert.throws(
      () => validerConfiguration(configuration({ familles: [] })),
      erreurDeCode('AUCUNE_FAMILLE'),
    );
  });

  it('refuse un nombre de manches qui n’est pas proposé', () => {
    assert.throws(
      () => validerConfiguration(configuration({ manches: 4 as never })),
      erreurDeCode('NOMBRE_DE_MANCHES_INVALIDE'),
    );
  });

  it('accepte « Complice démasqué, complice ruiné » cochée ou non, et une configuration qui n’en dit rien', () => {
    for (const compliceDemasqueRuine of [true, false]) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ compliceDemasqueRuine })));
    }
    assert.doesNotThrow(() => validerConfiguration({ prenoms: prenoms(4), manches: 3 }));
  });

  it('refuse une valeur de « Complice démasqué, complice ruiné » qui n’est ni oui ni non', () => {
    for (const compliceDemasqueRuine of ['oui', 1, null]) {
      assert.throws(
        () =>
          validerConfiguration(
            configuration({ compliceDemasqueRuine: compliceDemasqueRuine as never }),
          ),
        erreurDeCode('COMPLICE_RUINE_INVALIDE'),
        String(compliceDemasqueRuine),
      );
    }
  });

  it('joue sans « Complice démasqué, complice ruiné » quand la configuration n’en dit rien', () => {
    assert.equal(compliceDemasqueRuineDe({ prenoms: prenoms(4), manches: 3 }), false);
    assert.equal(compliceDemasqueRuineDe(configuration({ compliceDemasqueRuine: true })), true);
  });
});
