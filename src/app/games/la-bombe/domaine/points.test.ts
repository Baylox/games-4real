import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { explosionsParJoueur, pointsDeLaManche, pointsDeLaPartie } from './points';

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
});
