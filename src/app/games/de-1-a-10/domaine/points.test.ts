import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BONUS_DU_CAPITAINE,
  bonnesPlacesDeLaPartie,
  POINTS_PAR_BONNE_PLACE,
  pointsDeLaManche,
  pointsDeLaPartie,
} from './points';

/** Alice 7, Bruno 2, Chloé 10, David 4 : l'ordre juste est Bruno, David, Alice, Chloé. */
const NUMEROS = [7, 2, 10, 4];
const ORDRE_JUSTE = [1, 3, 0, 2];
/** Bruno et David échangés. */
const ORDRE_PRESQUE_JUSTE = [3, 1, 0, 2];
const ORDRE_TOUT_FAUX = [2, 0, 3, 1];

describe('points de De 1 à 10', () => {
  it('donne 1 point par bonne place et 2 points de plus au capitaine sans faute', () => {
    assert.equal(POINTS_PAR_BONNE_PLACE, 1);
    assert.equal(BONUS_DU_CAPITAINE, 2);
  });

  it('donne 1 point à chaque joueur rangé à la bonne place', () => {
    assert.deepEqual(
      pointsDeLaManche({ ordre: ORDRE_PRESQUE_JUSTE, numeros: NUMEROS }, 0),
      [1, 0, 1, 0],
    );
  });

  it('ne donne rien quand personne n’est à sa place', () => {
    assert.deepEqual(
      pointsDeLaManche({ ordre: ORDRE_TOUT_FAUX, numeros: NUMEROS }, 0),
      [0, 0, 0, 0],
    );
  });

  it('donne 2 points de plus au capitaine quand tout l’ordre est juste', () => {
    assert.deepEqual(pointsDeLaManche({ ordre: ORDRE_JUSTE, numeros: NUMEROS }, 0), [3, 1, 1, 1]);
    assert.deepEqual(pointsDeLaManche({ ordre: ORDRE_JUSTE, numeros: NUMEROS }, 2), [1, 1, 3, 1]);
  });

  it('ne donne pas de bonus au capitaine pour un ordre presque juste', () => {
    assert.deepEqual(
      pointsDeLaManche({ ordre: ORDRE_PRESQUE_JUSTE, numeros: NUMEROS }, 2),
      [1, 0, 1, 0],
    );
  });

  it('cumule les manches, avec un capitaine différent à chacune', () => {
    const manches = [
      { ordre: ORDRE_JUSTE, numeros: NUMEROS },
      { ordre: ORDRE_PRESQUE_JUSTE, numeros: NUMEROS },
      { ordre: ORDRE_JUSTE, numeros: NUMEROS },
    ];

    // Manche 1, capitaine Alice : 3 1 1 1. Manche 2 : 1 0 1 0. Manche 3, capitaine Chloé : 1 1 3 1.
    assert.deepEqual(pointsDeLaPartie(4, manches), [5, 2, 5, 2]);
    assert.deepEqual(pointsDeLaPartie(4, []), [0, 0, 0, 0]);
  });

  it('compte les bonnes places de chacun sur toute la partie', () => {
    const manches = [
      { ordre: ORDRE_JUSTE, numeros: NUMEROS },
      { ordre: ORDRE_PRESQUE_JUSTE, numeros: NUMEROS },
      { ordre: ORDRE_TOUT_FAUX, numeros: NUMEROS },
    ];

    assert.deepEqual(bonnesPlacesDeLaPartie(4, manches), [2, 1, 2, 1]);
    assert.deepEqual(bonnesPlacesDeLaPartie(3, []), [0, 0, 0]);
  });
});
