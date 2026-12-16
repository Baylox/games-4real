import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, pourChaqueGraine } from './aides-test';
import { distribuerNumeros, NUMERO_MAXIMUM, NUMERO_MINIMUM } from './numeros';

describe('numéros secrets', () => {
  it('vont de 1 à 10', () => {
    assert.equal(NUMERO_MINIMUM, 1);
    assert.equal(NUMERO_MAXIMUM, 10);
  });

  it('donne à chaque joueur un numéro entier de 1 à 10, quelle que soit la graine', () => {
    pourChaqueGraine((alea, graine) => {
      for (let nombre = 3; nombre <= 10; nombre++) {
        const numeros = distribuerNumeros(nombre, alea);

        assert.equal(numeros.length, nombre);
        for (const numero of numeros) {
          assert.ok(Number.isInteger(numero), `graine ${graine} : ${numero}`);
          assert.ok(numero >= 1 && numero <= 10, `graine ${graine} : ${numero}`);
        }
      }
    });
  });

  it('ne donne jamais deux fois le même numéro', () => {
    pourChaqueGraine((alea, graine) => {
      for (let nombre = 3; nombre <= 10; nombre++) {
        const numeros = distribuerNumeros(nombre, alea);

        assert.equal(new Set(numeros).size, nombre, `graine ${graine} : ${numeros.join(', ')}`);
      }
    });
  });

  it('distribue les dix numéros à dix joueurs', () => {
    pourChaqueGraine((alea) => {
      assert.deepEqual(
        [...distribuerNumeros(10, alea)].sort((a, b) => a - b),
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      );
    });
  });

  it('peut donner chaque numéro à chaque joueur', () => {
    const vus = Array.from({ length: 3 }, () => new Set<number>());
    pourChaqueGraine((alea) => {
      distribuerNumeros(3, alea).forEach((numero, joueur) => vus[joueur].add(numero));
    });

    for (const numeros of vus) {
      assert.equal(numeros.size, 10);
    }
  });

  it('ne range pas les numéros dans l’ordre de la tablée', () => {
    let croissants = 0;
    pourChaqueGraine((alea) => {
      const numeros = distribuerNumeros(4, alea);
      if (numeros.every((numero, joueur) => joueur === 0 || numero > numeros[joueur - 1])) {
        croissants++;
      }
    });

    assert.ok(croissants < 40, `${croissants} tirages déjà dans l’ordre sur 300`);
  });

  it('refuse plus de joueurs qu’il n’y a de numéros', () => {
    assert.throws(() => distribuerNumeros(11, () => 0.5), erreurDeCode('TROP_DE_JOUEURS'));
  });
});
