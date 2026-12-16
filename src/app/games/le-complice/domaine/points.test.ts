import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  compliceDemasque,
  detailDeLaManche,
  POINTS_DU_COMPLICE_INAPERCU,
  POINTS_PAR_BONNE_REPONSE,
  POINTS_POUR_LE_COMPLICE_DESIGNE,
  pointsDeLaManche,
  pointsDeLaPartie,
  voixContre,
} from './points';
import type { MancheJouee } from './types';

// Alice, Bruno, Chloé, David : Chloé (2) est complice.
const ALICE = 0;
const BRUNO = 1;
const CHLOE = 2;
const DAVID = 3;

describe('points du Complice', () => {
  it('donne 1 point par bonne réponse, 2 pour avoir désigné le complice, 3 au complice inaperçu', () => {
    assert.equal(POINTS_PAR_BONNE_REPONSE, 1);
    assert.equal(POINTS_POUR_LE_COMPLICE_DESIGNE, 2);
    assert.equal(POINTS_DU_COMPLICE_INAPERCU, 3);
  });

  it('compte les voix contre un joueur', () => {
    assert.equal(voixContre([CHLOE, CHLOE, DAVID, CHLOE], CHLOE), 3);
    assert.equal(voixContre([CHLOE, CHLOE, DAVID, CHLOE], DAVID), 1);
    assert.equal(voixContre([CHLOE, CHLOE, DAVID, CHLOE], ALICE), 0);
  });

  describe('le complice est démasqué dès que la moitié des autres l’ont désigné', () => {
    it('à 4 joueurs : 2 voix sur 3 le démasquent, 1 ne suffit pas', () => {
      assert.equal(compliceDemasque([DAVID, DAVID, ALICE, CHLOE], DAVID), true);
      assert.equal(compliceDemasque([DAVID, ALICE, ALICE, CHLOE], DAVID), false);
      assert.equal(compliceDemasque([BRUNO, ALICE, ALICE, CHLOE], DAVID), false);
      assert.equal(compliceDemasque([CHLOE, CHLOE, ALICE, ALICE], CHLOE), true);
    });

    it('à 5 joueurs : 2 voix sur 4 suffisent', () => {
      assert.equal(compliceDemasque([4, 4, 0, 0, 0], 4), true);
      assert.equal(compliceDemasque([4, 2, 0, 0, 0], 4), false);
    });
  });

  it('reprend l’exemple de la règle : Chloé démasquée par Alice et David', () => {
    // Alice 3/5, Bruno 2/5, Chloé 4/5, David 5/5. Alice et David désignent Chloé, Bruno désigne
    // David, Chloé désigne Alice.
    const manche: MancheJouee = {
      complice: CHLOE,
      bonnesReponses: [3, 2, 4, 5],
      votes: [CHLOE, DAVID, ALICE, CHLOE],
    };

    assert.deepEqual(pointsDeLaManche(manche), [5, 2, 4, 7]);
    assert.deepEqual(detailDeLaManche(manche), [
      { bonnesReponses: 3, aDesigneLeComplice: true, compliceInapercu: false, points: 5 },
      { bonnesReponses: 2, aDesigneLeComplice: false, compliceInapercu: false, points: 2 },
      { bonnesReponses: 4, aDesigneLeComplice: false, compliceInapercu: false, points: 4 },
      { bonnesReponses: 5, aDesigneLeComplice: true, compliceInapercu: false, points: 7 },
    ]);
  });

  it('donne 3 points de plus au complice que moins de la moitié des autres ont désigné', () => {
    const manche: MancheJouee = {
      complice: CHLOE,
      bonnesReponses: [3, 2, 4, 5],
      votes: [DAVID, DAVID, ALICE, CHLOE],
    };

    assert.deepEqual(pointsDeLaManche(manche), [3, 2, 7, 7]);
    assert.equal(detailDeLaManche(manche)[CHLOE].compliceInapercu, true);
  });

  it('cumule les points des manches', () => {
    const manches: MancheJouee[] = [
      { complice: CHLOE, bonnesReponses: [3, 2, 4, 5], votes: [CHLOE, DAVID, ALICE, CHLOE] },
      { complice: ALICE, bonnesReponses: [5, 1, 0, 2], votes: [BRUNO, CHLOE, DAVID, BRUNO] },
    ];

    assert.deepEqual(pointsDeLaPartie(4, []), [0, 0, 0, 0]);
    assert.deepEqual(pointsDeLaPartie(4, manches), [5 + 8, 2 + 1, 4 + 0, 7 + 2]);
  });
});
