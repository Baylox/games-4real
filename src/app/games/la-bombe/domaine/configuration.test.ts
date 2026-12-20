import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import {
  demiTourDe,
  derniereMancheExplosiveDe,
  estNombreDeManches,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
  mecheDe,
  validerConfiguration,
} from './configuration';

describe('configuration de La bombe', () => {
  it('se joue de 3 à 12 joueurs', () => {
    assert.equal(JOUEURS_MINIMUM, 3);
    assert.equal(JOUEURS_MAXIMUM, 12);
  });

  it('propose 3, 5 ou 10 manches, 5 par défaut', () => {
    assert.deepEqual(MANCHES_POSSIBLES, [3, 5, 10]);
    assert.equal(MANCHES_PAR_DEFAUT, 5);
  });

  it('reconnaît ses nombres de manches et refuse le reste', () => {
    for (const manches of MANCHES_POSSIBLES) {
      assert.equal(estNombreDeManches(manches), true, String(manches));
    }
    for (const autre of [0, 1, 4, 7, 5.5, '5', true, null, undefined]) {
      assert.equal(estNombreDeManches(autre), false, String(autre));
    }
  });

  it('accepte de 3 à 12 joueurs, pour chaque nombre de manches', () => {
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
      () => validerConfiguration(configuration({ manches: 4 as never })),
      erreurDeCode('NOMBRE_DE_MANCHES_INVALIDE'),
    );
  });

  it('accepte une configuration sans familles, comme celles enregistrées avant leur arrivée', () => {
    assert.doesNotThrow(() => validerConfiguration({ prenoms: prenoms(4), manches: 3 }));
  });

  it('accepte une ou plusieurs familles de thèmes cochées', () => {
    for (const familles of [['pour-les-petits'], ['a-table', 'voyages']]) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ familles })));
    }
  });

  it('refuse de lancer la partie sans aucune famille de thèmes cochée', () => {
    assert.throws(
      () => validerConfiguration(configuration({ familles: [] })),
      erreurDeCode('AUCUNE_FAMILLE'),
    );
  });

  it('accepte la mèche normale ou la courte, et une configuration sans mèche', () => {
    for (const meche of ['normale', 'courte'] as const) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ meche })));
    }
    assert.doesNotThrow(() => validerConfiguration({ prenoms: prenoms(4), manches: 5 }));
  });

  it('refuse une mèche qui n’est pas proposée', () => {
    for (const meche of ['longue', '', 30]) {
      assert.throws(
        () => validerConfiguration(configuration({ meche: meche as never })),
        erreurDeCode('MECHE_INVALIDE'),
        String(meche),
      );
    }
  });

  it('joue la mèche normale quand la configuration n’en dit rien', () => {
    assert.equal(mecheDe({ prenoms: prenoms(4), manches: 5 }), 'normale');
    assert.equal(mecheDe(configuration({ meche: 'courte' })), 'courte');
    assert.equal(mecheDe(configuration({ meche: 'normale' })), 'normale');
  });

  it('accepte « Dernière manche explosive » cochée ou non, et une configuration qui n’en dit rien', () => {
    for (const derniereMancheExplosive of [true, false]) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ derniereMancheExplosive })));
    }
    assert.doesNotThrow(() => validerConfiguration({ prenoms: prenoms(4), manches: 5 }));
  });

  it('refuse une valeur de « Dernière manche explosive » qui n’est ni oui ni non', () => {
    for (const derniereMancheExplosive of ['oui', 1, null]) {
      assert.throws(
        () =>
          validerConfiguration(
            configuration({ derniereMancheExplosive: derniereMancheExplosive as never }),
          ),
        erreurDeCode('DERNIERE_MANCHE_INVALIDE'),
        String(derniereMancheExplosive),
      );
    }
  });

  it('joue sans dernière manche explosive quand la configuration n’en dit rien', () => {
    assert.equal(derniereMancheExplosiveDe({ prenoms: prenoms(4), manches: 5 }), false);
    assert.equal(derniereMancheExplosiveDe(configuration({ derniereMancheExplosive: true })), true);
  });

  it('accepte « Demi-tour » coché ou non, et une configuration qui n’en dit rien', () => {
    for (const demiTour of [true, false]) {
      assert.doesNotThrow(() => validerConfiguration(configuration({ demiTour })));
    }
    assert.doesNotThrow(() => validerConfiguration({ prenoms: prenoms(4), manches: 5 }));
  });

  it('refuse une valeur de « Demi-tour » qui n’est ni oui ni non', () => {
    for (const demiTour of ['oui', 1, null]) {
      assert.throws(
        () => validerConfiguration(configuration({ demiTour: demiTour as never })),
        erreurDeCode('DEMI_TOUR_INVALIDE'),
        String(demiTour),
      );
    }
  });

  it('joue sans demi-tour quand la configuration n’en dit rien', () => {
    assert.equal(demiTourDe({ prenoms: prenoms(4), manches: 5 }), false);
    assert.equal(demiTourDe(configuration({ demiTour: true })), true);
  });
});
