import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ajouterPoints,
  classement,
  desPointsSontMarques,
  estScores,
  gainsDesInscrits,
  renommerDansScores,
  retirerDesScores,
  SCORES_VIDES,
  type Scores,
} from './scores';

const SCORES: Scores = Object.freeze([
  Object.freeze({ prenom: 'Alice', points: 6 }),
  Object.freeze({ prenom: 'Bruno', points: 2 }),
]);

describe('scores', () => {
  describe('gainsDesInscrits', () => {
    it('garde les gains des joueurs inscrits, dans leur ordre', () => {
      assert.deepEqual(
        gainsDesInscrits(
          [
            { prenom: 'Léa', points: 2 },
            { prenom: 'Tom', points: 1 },
            { prenom: 'Zoé', points: 1 },
          ],
          ['Lou', 'Tom'],
        ),
        [{ prenom: 'Tom', points: 1 }],
      );
    });

    it('reconnaît un inscrit quelle que soit la casse ou les espaces', () => {
      assert.deepEqual(gainsDesInscrits([{ prenom: 'tom ', points: 3 }], ['Tom']), [
        { prenom: 'tom ', points: 3 },
      ]);
    });

    it('ne garde rien quand la liste des joueurs a été vidée', () => {
      assert.deepEqual(gainsDesInscrits([{ prenom: 'Tom', points: 3 }], []), []);
    });

    it('garde tout quand la liste des joueurs n’a jamais été enregistrée', () => {
      assert.deepEqual(gainsDesInscrits([{ prenom: 'Tom', points: 3 }], null), [
        { prenom: 'Tom', points: 3 },
      ]);
    });
  });

  describe('ajouterPoints', () => {
    it('part de scores vides', () => {
      assert.deepEqual(SCORES_VIDES, []);
    });

    it('cumule les points des joueurs connus et ajoute les nouveaux, même à zéro point', () => {
      const resultat = ajouterPoints(SCORES, [
        { prenom: 'Alice', points: 2 },
        { prenom: 'Chloé', points: 0 },
      ]);
      assert.deepEqual(resultat, [
        { prenom: 'Alice', points: 8 },
        { prenom: 'Bruno', points: 2 },
        { prenom: 'Chloé', points: 0 },
      ]);
    });

    it('reconnaît un joueur sans tenir compte de la casse et garde son écriture d’origine', () => {
      assert.deepEqual(ajouterPoints(SCORES, [{ prenom: 'BRUNO', points: 6 }]), [
        { prenom: 'Alice', points: 6 },
        { prenom: 'Bruno', points: 8 },
      ]);
    });

    it('cumule les parties successives, quel que soit le jeu', () => {
      const apresIntrus = ajouterPoints(SCORES_VIDES, [{ prenom: 'Alice', points: 6 }]);
      const apresAutreJeu = ajouterPoints(apresIntrus, [{ prenom: 'Alice', points: 3 }]);
      assert.deepEqual(apresAutreJeu, [{ prenom: 'Alice', points: 9 }]);
    });

    it('ne modifie pas les scores reçus', () => {
      ajouterPoints(SCORES, [{ prenom: 'Alice', points: 2 }]);
      assert.deepEqual(SCORES, [
        { prenom: 'Alice', points: 6 },
        { prenom: 'Bruno', points: 2 },
      ]);
    });
  });

  describe('classement', () => {
    it('trie par points décroissants avec un rang par joueur', () => {
      const scores: Scores = [
        { prenom: 'Bruno', points: 2 },
        { prenom: 'Alice', points: 8 },
        { prenom: 'Chloé', points: 4 },
      ];
      assert.deepEqual(classement(scores), [
        { rang: 1, prenom: 'Alice', points: 8 },
        { rang: 2, prenom: 'Chloé', points: 4 },
        { rang: 3, prenom: 'Bruno', points: 2 },
      ]);
    });

    it('donne le même rang aux ex æquo, saute les rangs suivants et les range par prénom', () => {
      const scores: Scores = [
        { prenom: 'Emma', points: 2 },
        { prenom: 'David', points: 6 },
        { prenom: 'Chloé', points: 6 },
        { prenom: 'Bruno', points: 2 },
        { prenom: 'Alice', points: 0 },
      ];
      assert.deepEqual(classement(scores), [
        { rang: 1, prenom: 'Chloé', points: 6 },
        { rang: 1, prenom: 'David', points: 6 },
        { rang: 3, prenom: 'Bruno', points: 2 },
        { rang: 3, prenom: 'Emma', points: 2 },
        { rang: 5, prenom: 'Alice', points: 0 },
      ]);
    });

    it('range les prénoms accentués à leur place alphabétique', () => {
      const scores: Scores = [
        { prenom: 'Fanny', points: 1 },
        { prenom: 'Élodie', points: 1 },
        { prenom: 'Denis', points: 1 },
      ];
      assert.deepEqual(
        classement(scores).map((ligne) => ligne.prenom),
        ['Denis', 'Élodie', 'Fanny'],
      );
    });

    it('renvoie un classement vide pour des scores vides', () => {
      assert.deepEqual(classement(SCORES_VIDES), []);
    });
  });

  describe('renommerDansScores', () => {
    it('reporte les points sur le nouveau prénom', () => {
      assert.deepEqual(renommerDansScores(SCORES, 'alice', 'Alice B.'), [
        { prenom: 'Alice B.', points: 6 },
        { prenom: 'Bruno', points: 2 },
      ]);
    });

    it('fusionne les points si le nouveau prénom a déjà des scores', () => {
      assert.deepEqual(renommerDansScores(SCORES, 'Bruno', 'alice'), [
        { prenom: 'Alice', points: 8 },
      ]);
    });

    it('ne change rien pour un prénom sans score', () => {
      assert.deepEqual(renommerDansScores(SCORES, 'Chloé', 'Chloé B.'), SCORES);
    });
  });

  describe('retirerDesScores', () => {
    it('retire le joueur sans tenir compte de la casse', () => {
      assert.deepEqual(retirerDesScores(SCORES, 'ALICE'), [{ prenom: 'Bruno', points: 2 }]);
    });
  });

  describe('estScores', () => {
    it('accepte des scores valides', () => {
      assert.equal(estScores([]), true);
      assert.equal(estScores([{ prenom: 'Alice', points: 6 }]), true);
    });

    it('rejette toute autre forme', () => {
      const invalides: unknown[] = [
        null,
        {},
        [{ prenom: 'Alice' }],
        [{ prenom: '', points: 2 }],
        [{ prenom: 'Alice', points: '6' }],
        [{ prenom: 'Alice', points: Number.NaN }],
        [{ prenom: 'Alice', points: -1 }],
      ];
      for (const valeur of invalides) {
        assert.equal(estScores(valeur), false, JSON.stringify(valeur));
      }
    });
  });

  describe('desPointsSontMarques', () => {
    it('dit non tant que personne n’a de points', () => {
      assert.equal(desPointsSontMarques(SCORES_VIDES), false);
      assert.equal(desPointsSontMarques([{ prenom: 'Alice', points: 0 }]), false);
    });

    it('dit oui dès qu’un joueur a marqué', () => {
      assert.equal(
        desPointsSontMarques([
          { prenom: 'Alice', points: 0 },
          { prenom: 'Bruno', points: 1 },
        ]),
        true,
      );
    });
  });
});
