import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { avecPendule, configuration, erreurDeCode } from './aides-test';
import {
  inverserLesCouleurs,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  validerConfiguration,
} from './configuration';
import type { Ajout, Minutes } from './types';

describe('configuration d’Échecs au dé', () => {
  it('se lance avec 2 à 12 joueurs présents, dont deux jouent', () => {
    assert.equal(JOUEURS_MINIMUM, 2);
    assert.equal(JOUEURS_MAXIMUM, 12);
  });

  it('accepte l’exemple : Léa avec les blancs, Bruno avec les noirs', () => {
    assert.doesNotThrow(() => validerConfiguration(configuration()));
  });

  it('refuse autre chose que deux joueurs', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa'] })),
      erreurDeCode('DEUX_JOUEURS_ATTENDUS'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa', 'Bruno', 'Tom'] })),
      erreurDeCode('DEUX_JOUEURS_ATTENDUS'),
    );
  });

  it('refuse un prénom vide, ou le même joueur des deux côtés, sans tenir compte de la casse', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa', '  '] })),
      erreurDeCode('PRENOM_VIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa', 'léa '] })),
      erreurDeCode('MEME_JOUEUR'),
    );
  });

  it('inverse les couleurs', () => {
    assert.deepEqual(inverserLesCouleurs(configuration()), { prenoms: ['Bruno', 'Léa'] });
  });

  describe('avec la pendule', () => {
    it('accepte une partie sans limite de temps, comme avant l’option, ou avec ses temps prêts', () => {
      assert.doesNotThrow(() => validerConfiguration(configuration({ avecPendule: false })));
      assert.doesNotThrow(() =>
        validerConfiguration(configuration({ avecPendule: false, minutes: [5, 5], ajout: 0 })),
      );
    });

    it('accepte les temps et l’ajout de La pendule d’échecs', () => {
      assert.doesNotThrow(() => validerConfiguration(avecPendule()));
      assert.doesNotThrow(() => validerConfiguration(avecPendule({ minutes: [1, 30], ajout: 5 })));
    });

    it('refuse des minutes hors de la liste, ou manquantes avec la pendule', () => {
      for (const minutes of [[4, 5], [5], [5, 5, 5], [0, 5], ['5', 5]] as unknown as Minutes[][]) {
        assert.throws(
          () => validerConfiguration(avecPendule({ minutes })),
          erreurDeCode('TEMPS_INVALIDE'),
          JSON.stringify(minutes),
        );
      }
      assert.throws(
        () => validerConfiguration({ prenoms: ['Léa', 'Bruno'], avecPendule: true, ajout: 0 }),
        erreurDeCode('TEMPS_INVALIDE'),
      );
      assert.throws(
        () =>
          validerConfiguration(
            configuration({ avecPendule: false, minutes: [4, 5] as unknown as Minutes[] }),
          ),
        erreurDeCode('TEMPS_INVALIDE'),
      );
    });

    it('refuse un ajout hors de la liste, ou manquant avec la pendule', () => {
      assert.throws(
        () => validerConfiguration(avecPendule({ ajout: 3 as Ajout })),
        erreurDeCode('AJOUT_INVALIDE'),
      );
      assert.throws(
        () =>
          validerConfiguration({ prenoms: ['Léa', 'Bruno'], avecPendule: true, minutes: [5, 5] }),
        erreurDeCode('AJOUT_INVALIDE'),
      );
    });

    it('refuse un choix du temps qui n’est ni oui ni non', () => {
      assert.throws(
        () => validerConfiguration(avecPendule({ avecPendule: 'oui' as unknown as boolean })),
        erreurDeCode('TEMPS_INVALIDE'),
      );
    });

    it('inverse les couleurs : chacun garde son temps, et la pendule reste', () => {
      assert.deepEqual(inverserLesCouleurs(avecPendule({ minutes: [15, 5], ajout: 2 })), {
        prenoms: ['Bruno', 'Léa'],
        avecPendule: true,
        minutes: [5, 15],
        ajout: 2,
      });
    });
  });
});
