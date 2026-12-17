import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode } from './aides-test';
import {
  ACCUSATIONS_PAR_DEFAUT,
  inverserLesCouleurs,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  validerConfiguration,
} from './configuration';

describe('configuration d’Échec et paire', () => {
  it('se lance avec 2 à 12 joueurs présents, dont deux jouent', () => {
    assert.equal(JOUEURS_MINIMUM, 2);
    assert.equal(JOUEURS_MAXIMUM, 12);
  });

  it('donne une accusation à chacun par défaut', () => {
    assert.deepEqual(ACCUSATIONS_PAR_DEFAUT, [1, 1]);
  });

  it('accepte l’exemple, avec ou sans la pendule, et deux accusations pour l’un des joueurs', () => {
    assert.doesNotThrow(() => validerConfiguration(configuration()));
    assert.doesNotThrow(() =>
      validerConfiguration(configuration({ avecPendule: true, minutes: [15, 5], ajout: 2 })),
    );
    assert.doesNotThrow(() => validerConfiguration(configuration({ accusations: [2, 1] })));
    assert.doesNotThrow(() => validerConfiguration(configuration({ accusations: [1, 2] })));
  });

  it('refuse ce que refuse La pendule d’échecs : joueurs, temps et ajout', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa'] })),
      erreurDeCode('DEUX_JOUEURS_ATTENDUS'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa', ' '] })),
      erreurDeCode('PRENOM_VIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa', 'léa'] })),
      erreurDeCode('MEME_JOUEUR'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ minutes: [4 as never, 5] })),
      erreurDeCode('TEMPS_INVALIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ ajout: 3 as never })),
      erreurDeCode('AJOUT_INVALIDE'),
    );
  });

  it('refuse un choix de temps qui n’est pas un oui ou un non', () => {
    assert.throws(
      () => validerConfiguration(configuration({ avecPendule: 'oui' as never })),
      erreurDeCode('TEMPS_INVALIDE'),
    );
  });

  it('refuse deux accusations pour les deux joueurs, ou un autre nombre', () => {
    for (const accusations of [[2, 2], [0, 1], [1, 3], [1], [1, 1, 1], ['1', 1]]) {
      assert.throws(
        () => validerConfiguration(configuration({ accusations: accusations as never })),
        erreurDeCode('ACCUSATIONS_INVALIDES'),
        JSON.stringify(accusations),
      );
    }
  });

  it('inverse les couleurs : chacun garde son temps et ses accusations', () => {
    assert.deepEqual(
      inverserLesCouleurs(
        configuration({ avecPendule: true, minutes: [15, 5], ajout: 2, accusations: [1, 2] }),
      ),
      {
        prenoms: ['Papi', 'Léa'],
        avecPendule: true,
        minutes: [5, 15],
        ajout: 2,
        accusations: [2, 1],
      },
    );
  });
});
