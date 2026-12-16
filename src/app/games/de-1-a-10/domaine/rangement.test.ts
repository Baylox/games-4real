import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, pourChaqueGraine } from './aides-test';
import { distribuerNumeros } from './numeros';
import {
  bienPlaces,
  descendre,
  estOrdre,
  monter,
  ordreInitial,
  ordreJuste,
  toutEstJuste,
} from './rangement';

describe('rangement des joueurs', () => {
  it('part de l’ordre de la tablée, qui ne dit rien des numéros', () => {
    assert.deepEqual(ordreInitial(4), [0, 1, 2, 3]);
  });

  it('fait monter un joueur d’une place', () => {
    assert.deepEqual(monter([0, 1, 2, 3], 2), [0, 2, 1, 3]);
    assert.deepEqual(monter([0, 1, 2, 3], 3), [0, 1, 3, 2]);
  });

  it('fait descendre un joueur d’une place', () => {
    assert.deepEqual(descendre([0, 1, 2, 3], 0), [1, 0, 2, 3]);
    assert.deepEqual(descendre([0, 1, 2, 3], 2), [0, 1, 3, 2]);
  });

  it('laisse le premier en haut et le dernier en bas', () => {
    const ordre = [2, 0, 1];

    assert.equal(monter(ordre, 0), ordre);
    assert.equal(descendre(ordre, 2), ordre);
  });

  it('refuse une place qui n’existe pas', () => {
    for (const position of [-1, 3, 1.5, Number.NaN]) {
      assert.throws(() => monter([0, 1, 2], position), erreurDeCode('PLACE_INVALIDE'));
      assert.throws(() => descendre([0, 1, 2], position), erreurDeCode('PLACE_INVALIDE'));
    }
  });

  it('ne modifie pas l’ordre reçu', () => {
    const ordre = Object.freeze([0, 1, 2]);

    assert.doesNotThrow(() => monter(ordre, 1));
    assert.doesNotThrow(() => descendre(ordre, 1));
  });

  it('permet d’atteindre n’importe quel ordre à coups de « monter » et « descendre »', () => {
    let ordre: readonly number[] = ordreInitial(4);
    // Amène le joueur 3 tout en haut, puis le joueur 0 tout en bas.
    ordre = monter(monter(monter(ordre, 3), 2), 1);
    assert.deepEqual(ordre, [3, 0, 1, 2]);
    ordre = descendre(descendre(ordre, 1), 2);
    assert.deepEqual(ordre, [3, 1, 2, 0]);
  });

  it('reconnaît un ordre : chaque joueur une fois et une seule', () => {
    assert.equal(estOrdre([2, 0, 1], 3), true);
    for (const autre of [[0, 1], [0, 1, 1], [0, 1, 3], [0, 1, 2, 3], ['0', 1, 2], null, 'ordre']) {
      assert.equal(estOrdre(autre, 3), false, JSON.stringify(autre));
    }
  });
});

describe('ordre juste', () => {
  it('range les joueurs du plus petit numéro au plus grand', () => {
    // Alice 7, Bruno 2, Chloé 10, David 4.
    assert.deepEqual(ordreJuste([7, 2, 10, 4]), [1, 3, 0, 2]);
  });

  it('dit pour chaque joueur s’il est à la bonne place', () => {
    assert.deepEqual(bienPlaces([1, 3, 0, 2], [7, 2, 10, 4]), [true, true, true, true]);
    // Bruno et David échangés : Alice et Chloé restent à leur place.
    assert.deepEqual(bienPlaces([3, 1, 0, 2], [7, 2, 10, 4]), [true, false, true, false]);
    assert.deepEqual(bienPlaces([2, 0, 3, 1], [7, 2, 10, 4]), [false, false, false, false]);
  });

  it('ne trouve tout juste que l’ordre exact', () => {
    assert.equal(toutEstJuste([1, 3, 0, 2], [7, 2, 10, 4]), true);
    assert.equal(toutEstJuste([3, 1, 0, 2], [7, 2, 10, 4]), false);
  });

  it('trouve toujours juste l’ordre juste, quels que soient les numéros', () => {
    pourChaqueGraine((alea, graine) => {
      const numeros = distribuerNumeros(6, alea);
      const ordre = ordreJuste(numeros);

      assert.equal(toutEstJuste(ordre, numeros), true, `graine ${graine}`);
      for (let place = 1; place < ordre.length; place++) {
        assert.ok(numeros[ordre[place]] > numeros[ordre[place - 1]], `graine ${graine}`);
      }
    });
  });
});
