import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode } from './aides-test';
import {
  inverserLesCouleurs,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  validerConfiguration,
} from './configuration';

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
});
