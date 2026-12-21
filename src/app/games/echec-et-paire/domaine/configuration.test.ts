import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode } from './aides-test';
import {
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

  it('accepte l’exemple, avec ou sans la pendule', () => {
    assert.doesNotThrow(() => validerConfiguration(configuration()));
    assert.doesNotThrow(() =>
      validerConfiguration(configuration({ avecPendule: true, minutes: [15, 5], ajout: 2 })),
    );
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

  it('accepte l’option « Touché en silence », cochée, décochée ou absente', () => {
    assert.doesNotThrow(() => validerConfiguration(configuration({ toucheEnSilence: true })));
    assert.doesNotThrow(() => validerConfiguration(configuration({ toucheEnSilence: false })));
    assert.equal('toucheEnSilence' in configuration(), false);
  });

  it('refuse une option « Touché en silence » qui n’est pas un oui ou un non', () => {
    assert.throws(
      () => validerConfiguration(configuration({ toucheEnSilence: 'oui' as never })),
      erreurDeCode('SILENCE_INVALIDE'),
    );
  });

  it('garde l’option « Touché en silence » quand les couleurs s’inversent', () => {
    assert.equal(
      inverserLesCouleurs(configuration({ toucheEnSilence: true })).toucheEnSilence,
      true,
    );
  });

  it('inverse les couleurs : chacun garde son temps', () => {
    assert.deepEqual(
      inverserLesCouleurs(configuration({ avecPendule: true, minutes: [15, 5], ajout: 2 })),
      { prenoms: ['Bruno', 'Léa'], avecPendule: true, minutes: [5, 15], ajout: 2 },
    );
  });

  it('n’a plus d’option des deux accusations : une configuration d’avant l’ignore', () => {
    const ancienne = { ...configuration(), accusations: [2, 1] };

    assert.doesNotThrow(() => validerConfiguration(ancienne));
    assert.equal('accusations' in inverserLesCouleurs(configuration()), false);
  });
});
