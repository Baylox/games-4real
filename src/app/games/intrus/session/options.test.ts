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
      dindon: { possible: false, joueursRequis: 5 },
      inseparables: { possible: false, joueursRequis: 6 },
      enqueteur: { possible: false, joueursRequis: 5 },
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

  describe('dindon', () => {
    it('devient possible à 5 joueurs avec un intrus', () => {
      assert.deepEqual(optionsDeConfiguration(prenoms(4), 1, DONNEES).dindon, {
        possible: false,
        joueursRequis: 5,
      });
      assert.deepEqual(optionsDeConfiguration(prenoms(5), 1, DONNEES).dindon, {
        possible: true,
        joueursRequis: 5,
      });
    });

    it('tient compte du joueur sans mot choisi : 6 joueurs avec un intrus, 8 avec deux', () => {
      assert.deepEqual(optionsDeConfiguration(prenoms(5), 1, DONNEES, true).dindon, {
        possible: false,
        joueursRequis: 6,
      });
      assert.equal(optionsDeConfiguration(prenoms(6), 1, DONNEES, true).dindon.possible, true);
      assert.deepEqual(optionsDeConfiguration(prenoms(7), 2, DONNEES, true).dindon, {
        possible: false,
        joueursRequis: 8,
      });
    });

    it('à 6 joueurs avec deux intrus, reste possible sans joueur sans mot', () => {
      assert.deepEqual(optionsDeConfiguration(prenoms(6), 2, DONNEES, false).dindon, {
        possible: true,
        joueursRequis: 6,
      });
    });

    it('ne change pas les options d’intrus et de joueur sans mot', () => {
      for (let nombre = 3; nombre <= 12; nombre++) {
        for (const nombreIntrus of [1, 2]) {
          const sansDindon = optionsDeConfiguration(prenoms(nombre), nombreIntrus, DONNEES);
          const avecSansMot = optionsDeConfiguration(prenoms(nombre), nombreIntrus, DONNEES, true);
          assert.deepEqual(avecSansMot.intrus, sansDindon.intrus);
          assert.deepEqual(avecSansMot.sansMot, sansDindon.sansMot);
        }
      }
    });
  });
  describe('inséparables', () => {
    it('deviennent possibles à 6 joueurs avec un intrus', () => {
      assert.deepEqual(optionsDeConfiguration(prenoms(5), 1, DONNEES).inseparables, {
        possible: false,
        joueursRequis: 6,
      });
      assert.deepEqual(optionsDeConfiguration(prenoms(6), 1, DONNEES).inseparables, {
        possible: true,
        joueursRequis: 6,
      });
    });

    it('restent possibles à 6 joueurs avec deux intrus, un joueur sans mot ou un provocateur', () => {
      assert.equal(optionsDeConfiguration(prenoms(6), 2, DONNEES).inseparables.possible, true);
      assert.equal(
        optionsDeConfiguration(prenoms(6), 1, DONNEES, true).inseparables.possible,
        true,
      );
      assert.equal(
        optionsDeConfiguration(prenoms(6), 1, DONNEES, false, true).inseparables.possible,
        true,
      );
    });

    it('tiennent compte des autres rôles choisis : 7 joueurs avec un intrus, un joueur sans mot et un provocateur', () => {
      assert.deepEqual(optionsDeConfiguration(prenoms(6), 1, DONNEES, true, true).inseparables, {
        possible: false,
        joueursRequis: 7,
      });
      assert.equal(
        optionsDeConfiguration(prenoms(7), 1, DONNEES, true, true).inseparables.possible,
        true,
      );
    });

    it('demandent 8 joueurs avec deux intrus et un joueur sans mot, 9 avec le provocateur en plus', () => {
      assert.deepEqual(optionsDeConfiguration(prenoms(7), 2, DONNEES, true).inseparables, {
        possible: false,
        joueursRequis: 8,
      });
      assert.deepEqual(optionsDeConfiguration(prenoms(8), 2, DONNEES, true, true).inseparables, {
        possible: false,
        joueursRequis: 9,
      });
    });

    it('ne changent pas les autres options', () => {
      for (let nombre = 3; nombre <= 12; nombre++) {
        for (const nombreIntrus of [1, 2]) {
          const sans = optionsDeConfiguration(prenoms(nombre), nombreIntrus, DONNEES, true);
          const avec = optionsDeConfiguration(prenoms(nombre), nombreIntrus, DONNEES, true, true);
          assert.deepEqual(avec.intrus, sans.intrus);
          assert.deepEqual(avec.sansMot, sans.sansMot);
          assert.deepEqual(avec.dindon, sans.dindon);
        }
      }
    });
  });

  describe('enquêteur', () => {
    it('se joue à partir de 5 joueurs avec un intrus', () => {
      assert.deepEqual(optionsDeConfiguration(prenoms(4), 1, DONNEES).enqueteur, {
        possible: false,
        joueursRequis: 5,
      });
      assert.equal(optionsDeConfiguration(prenoms(5), 1, DONNEES).enqueteur.possible, true);
    });

    it('tient compte des autres rôles choisis, inséparables compris', () => {
      assert.deepEqual(optionsDeConfiguration(prenoms(6), 2, DONNEES, true).enqueteur, {
        possible: false,
        joueursRequis: 7,
      });
      assert.deepEqual(optionsDeConfiguration(prenoms(8), 2, DONNEES, true, true, true).enqueteur, {
        possible: false,
        joueursRequis: 9,
      });
    });

    it('ne dépend pas du vote secret pour le nombre de joueurs : l’écran le demande à part', () => {
      assert.equal(optionsDeConfiguration(prenoms(5), 1, DONNEES).enqueteur.possible, true);
    });
  });
});
