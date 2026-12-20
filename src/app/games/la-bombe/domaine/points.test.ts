import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  enTete,
  explosionsParJoueur,
  POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE,
  pointsDeLaManche,
  pointsDeLaPartie,
  pointsParEpargne,
} from './points';

describe('points de La bombe', () => {
  it('donne 1 point à tous les joueurs, sauf à celui qui tenait le téléphone', () => {
    assert.deepEqual(pointsDeLaManche(4, 0), [0, 1, 1, 1]);
    assert.deepEqual(pointsDeLaManche(4, 2), [1, 1, 0, 1]);
    assert.deepEqual(pointsDeLaManche(3, 2), [1, 1, 0]);
  });

  it('distribue un point de moins qu’il y a de joueurs à chaque explosion', () => {
    for (let nombre = 3; nombre <= 12; nombre++) {
      for (let perdant = 0; perdant < nombre; perdant++) {
        const points = pointsDeLaManche(nombre, perdant);
        assert.equal(points.length, nombre);
        assert.equal(points[perdant], 0);
        assert.equal(
          points.reduce((somme, valeur) => somme + valeur, 0),
          nombre - 1,
        );
      }
    }
  });

  it('compte les explosions de chacun', () => {
    assert.deepEqual(explosionsParJoueur(4, []), [0, 0, 0, 0]);
    assert.deepEqual(explosionsParJoueur(4, [1, 1, 3]), [0, 2, 0, 1]);
  });

  it('cumule les points des manches : une manche gagnée pour chaque explosion évitée', () => {
    assert.deepEqual(pointsDeLaPartie(4, []), [0, 0, 0, 0]);
    assert.deepEqual(pointsDeLaPartie(4, [1, 1, 3]), [3, 1, 3, 2]);
    assert.deepEqual(pointsDeLaPartie(3, [0, 0, 0, 0, 0]), [0, 5, 5]);
  });

  it('donne à chacun le nombre de manches moins ses explosions', () => {
    const explosions = [2, 0, 2, 1, 4, 2, 0, 3, 3, 2];
    const points = pointsDeLaPartie(5, explosions);
    const comptes = explosionsParJoueur(5, explosions);

    points.forEach((valeur, joueur) => {
      assert.equal(valeur, explosions.length - comptes[joueur]);
    });
  });

  describe('dernière manche explosive', () => {
    const EXPLOSIVE = { manches: 3, derniereMancheExplosive: true };

    it('donne 2 points à chaque épargné de la dernière manche, et 1 aux autres manches', () => {
      assert.equal(POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE, 2);
      assert.equal(pointsParEpargne(1, EXPLOSIVE), 1);
      assert.equal(pointsParEpargne(2, EXPLOSIVE), 1);
      assert.equal(pointsParEpargne(3, EXPLOSIVE), 2);
    });

    it('garde 1 point par épargné à la dernière manche sans l’option', () => {
      assert.equal(pointsParEpargne(3, { manches: 3 }), 1);
      assert.equal(pointsParEpargne(3, { manches: 3, derniereMancheExplosive: false }), 1);
      assert.equal(pointsParEpargne(3), 1);
    });

    it('compte 2 points par épargné, 0 au perdant, dans les points de la dernière manche', () => {
      assert.deepEqual(pointsDeLaManche(3, 2, 3, EXPLOSIVE), [2, 2, 0]);
      assert.deepEqual(pointsDeLaManche(3, 2, 2, EXPLOSIVE), [1, 1, 0]);
      assert.deepEqual(pointsDeLaManche(3, 2, 3, { manches: 3 }), [1, 1, 0]);
    });

    it('suit l’exemple des règles : Bruno, Alice puis Chloé sautent', () => {
      // Alice, Bruno, Chloé : Bruno saute à la manche 1, Alice à la 2, Chloé à la dernière.
      assert.deepEqual(pointsDeLaPartie(3, [1, 0], EXPLOSIVE), [1, 1, 2]);
      assert.deepEqual(pointsDeLaPartie(3, [1, 0, 2], EXPLOSIVE), [3, 3, 2]);
      assert.deepEqual(pointsDeLaPartie(3, [1, 0, 2], { manches: 3 }), [2, 2, 2]);
      assert.deepEqual(pointsDeLaPartie(3, [1, 0, 2]), [2, 2, 2]);
    });
  });
});

describe('joueurs en tête', () => {
  it('désigne celui qui a le plus de points', () => {
    assert.deepEqual(enTete([2, 3, 1]), [1]);
  });

  it('désigne tous les ex æquo en tête, dans l’ordre de la tablée', () => {
    assert.deepEqual(enTete([3, 1, 3, 2, 3]), [0, 2, 4]);
    assert.deepEqual(enTete([2, 2, 2]), [0, 1, 2]);
  });
});
