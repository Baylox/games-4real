import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  demarrer,
  EMMA,
  FAUSSE,
  jouer,
  JUSTE,
  lireLesCartes,
  LISTE_DE_QUESTIONS,
  LISTE_DE_RELANCES,
  passerAuDebat,
  passerAuPremierDebat,
  passerAuVote,
} from './aides-test';
import { carteDe, recitDeLaPartie, voteEnCours, questionEnCours } from './lecture';
import { passerALaSuite } from './session';

const ALICE = { id: 0, prenom: 'Alice' };
const BRUNO = { id: 1, prenom: 'Bruno' };
const CHLOE = { id: 2, prenom: 'Chloé' };
const DAVID = { id: 3, prenom: 'David' };
const EMMA_ = { id: 4, prenom: 'Emma' };

describe('la carte d’un joueur', () => {
  it('dit son camp et son lieu, rien sur l’autre complice', () => {
    assert.deepEqual(carteDe(demarrer(), 1), { joueur: BRUNO, complice: true, alibi: 'au casino' });
    assert.deepEqual(carteDe(demarrer(), 0), { joueur: ALICE, complice: false, alibi: 'au zoo' });
  });
});

describe('la consigne en cours', () => {
  it('porte son texte et qui répond en premier', () => {
    const premiere = lireLesCartes();
    assert.deepEqual(questionEnCours(premiere), {
      numero: 1,
      nombre: 3,
      texte: LISTE_DE_QUESTIONS[0],
      premier: CHLOE,
    });
    assert.deepEqual(questionEnCours(passerALaSuite(premiere)), {
      numero: 2,
      nombre: 3,
      texte: LISTE_DE_QUESTIONS[1],
      premier: ALICE,
    });
    assert.deepEqual(questionEnCours(passerALaSuite(passerAuPremierDebat())), {
      numero: 3,
      nombre: 3,
      texte: LISTE_DE_RELANCES[0],
      premier: DAVID,
    });
    assert.throws(() => questionEnCours(passerAuDebat()));
  });
});

describe('le vote en cours', () => {
  it('propose les mêmes prénoms à tous, votant compris', () => {
    const { votant, joueurs, dernier } = voteEnCours(passerAuVote());
    assert.deepEqual(votant, ALICE);
    assert.deepEqual(joueurs, [ALICE, BRUNO, CHLOE, DAVID, EMMA_]);
    assert.equal(dernier, false);
  });
});

describe('le récit de la partie', () => {
  it('nomme les complices, leur lieu, et ceux qui ont trouvé dans chaque camp', () => {
    const recit = recitDeLaPartie(jouer([JUSTE, JUSTE, [0, 3], [0, 1], JUSTE]));
    assert.equal(recit.vainqueur, 'complices');
    assert.deepEqual(recit.complices, [BRUNO, EMMA_]);
    assert.equal(recit.alibiCommun, 'au casino');
    assert.deepEqual(recit.trouveurs, [BRUNO, EMMA_]);
    assert.deepEqual(recit.temoins, [ALICE]);
    assert.deepEqual(recit.pieges, []);
  });

  it('raconte qui a piégé un complice, et où il était vraiment', () => {
    const recit = recitDeLaPartie(jouer([[1, 2], [1, 2], FAUSSE, FAUSSE, JUSTE]));
    // Emma, elle, a trouvé Bruno, et aucun innocent n'a la paire.
    assert.equal(recit.vainqueur, 'complices');
    assert.deepEqual(recit.trouveurs, [EMMA_]);
    assert.deepEqual(recit.pieges, [{ joueur: CHLOE, alibi: 'au bowling', trompes: [BRUNO] }]);
  });

  it('donne les alibis et les votes de tous', () => {
    const recit = recitDeLaPartie(jouer([JUSTE, JUSTE, FAUSSE, FAUSSE, JUSTE]));
    assert.deepEqual(recit.joueurs[0], {
      joueur: ALICE,
      complice: false,
      alibi: 'au zoo',
      touches: [BRUNO, EMMA_],
    });
    assert.equal(recit.joueurs[EMMA].complice, true);
    assert.equal(recit.joueurs.length, 5);
  });

  it('ne se lit pas avant la fin', () => {
    assert.throws(() => recitDeLaPartie(passerAuVote()));
  });
});
