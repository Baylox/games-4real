import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, prenoms } from './aides-test';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM, validerConfiguration } from './configuration';
import { partageDeLaNuit } from './partage';

describe('validerConfiguration', () => {
  it('accepte de 4 à 8 joueurs', () => {
    for (let nombre = JOUEURS_MINIMUM; nombre <= JOUEURS_MAXIMUM; nombre++) {
      assert.doesNotThrow(() => validerConfiguration({ prenoms: prenoms(nombre) }));
    }
    assert.equal(JOUEURS_MINIMUM, 4);
    assert.equal(JOUEURS_MAXIMUM, 8);
  });

  it('refuse trop peu ou trop de joueurs', () => {
    assert.throws(
      () => validerConfiguration({ prenoms: prenoms(3) }),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
    assert.throws(
      () => validerConfiguration({ prenoms: prenoms(9) }),
      erreurDeCode('TROP_DE_JOUEURS'),
    );
  });

  it('refuse un prénom vide ou en double', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Alice', ' ', 'Chloé', 'David'] })),
      erreurDeCode('PRENOM_VIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Alice', 'alice ', 'Léo', 'Zoé'] })),
      erreurDeCode('PRENOM_EN_DOUBLE'),
    );
  });
});

describe('partageDeLaNuit', () => {
  it('règle les voleurs et les appels selon la tablée, à 5 d’abord', () => {
    assert.deepEqual(
      [4, 5, 6, 7, 8].map((nombre) => {
        const { sieges, voleurs, appels } = partageDeLaNuit(nombre);
        return [nombre, sieges, voleurs, appels];
      }),
      [
        [4, 5, 2, 3],
        [5, 5, 2, 4],
        [6, 6, 2, 5],
        [7, 7, 3, 3],
        [8, 8, 3, 3],
      ],
    );
  });

  it('fait dormir un cinquième client à 4, et parler le répondeur à 7 et 8', () => {
    for (const nombre of [4, 5, 6, 7, 8]) {
      assert.equal(partageDeLaNuit(nombre).dormeur, nombre === 4);
      assert.equal(partageDeLaNuit(nombre).repondeur, nombre >= 7);
    }
  });

  it('à 5 et à 6, garantit qu’un voleur au moins décroche', () => {
    for (const nombre of [5, 6]) {
      const { voleurs, appels } = partageDeLaNuit(nombre);
      assert.ok(voleurs + appels > nombre, `${nombre} joueurs`);
    }
  });

  it('laisse toujours au moins une personne loin du téléphone', () => {
    for (const nombre of [4, 5, 6, 7, 8]) {
      assert.ok(partageDeLaNuit(nombre).appels < nombre);
    }
  });
});
