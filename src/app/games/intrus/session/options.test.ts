import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DONNEES, prenoms } from '../domaine/aides-test';
import { optionsDeConfiguration } from './options';

describe('optionsDeConfiguration', () => {
  it('à 3 joueurs : un seul intrus possible, pas de joueur sans mot', () => {
    assert.deepEqual(optionsDeConfiguration(prenoms(3), 1, DONNEES), {
      intrus: [
        { nombre: 1, possible: true, joueursRequis: 3 },
        { nombre: 2, possible: false, joueursRequis: 6 },
      ],
      sansMot: { possible: false, joueursRequis: 5 },
    });
  });

  it('à 5 joueurs avec un intrus : le joueur sans mot devient possible', () => {
    assert.deepEqual(optionsDeConfiguration(prenoms(5), 1, DONNEES).sansMot, {
      possible: true,
      joueursRequis: 5,
    });
  });

  it('à 6 joueurs : deux intrus possibles, mais alors pas de joueur sans mot avant 7 joueurs', () => {
    const options = optionsDeConfiguration(prenoms(6), 2, DONNEES);
    assert.deepEqual(options.intrus[1], { nombre: 2, possible: true, joueursRequis: 6 });
    assert.deepEqual(options.sansMot, { possible: false, joueursRequis: 7 });
    assert.equal(optionsDeConfiguration(prenoms(7), 2, DONNEES).sansMot.possible, true);
  });

  it('ne propose que les nombres d’intrus que le domaine accepte', () => {
    assert.deepEqual(
      optionsDeConfiguration(prenoms(12), 1, DONNEES).intrus.map((option) => option.nombre),
      [1, 2],
    );
  });
});
