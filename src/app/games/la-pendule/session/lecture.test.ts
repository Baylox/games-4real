import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { apres, auTourDeBruno, commencee, MINUTE } from './aides-test';
import { resultatDeLaPartie } from './lecture';
import { constaterChute, declarerFin } from './session';

describe('resultatDeLaPartie', () => {
  it('Bruno perd au temps : Léa gagne au temps et marque 3 points', () => {
    const session = figer(constaterChute(auTourDeBruno(), apres(20_000 + 5 * MINUTE)));

    assert.deepEqual(resultatDeLaPartie(session), {
      comment: 'temps',
      gagnant: { id: 0, prenom: 'Léa' },
      joueurs: [
        { id: 0, prenom: 'Léa', camp: 'blancs', restant: 15 * MINUTE - 20_000, points: 3 },
        { id: 1, prenom: 'Bruno', camp: 'noirs', restant: 0, points: 0 },
      ],
    });
  });

  it('mat ou abandon : le vainqueur désigné marque 3 points', () => {
    const session = figer(
      declarerFin(auTourDeBruno(), apres(25_000), { comment: 'mat', gagnant: 1 }),
    );
    const resultat = resultatDeLaPartie(session);

    assert.equal(resultat.comment, 'mat');
    assert.deepEqual(resultat.gagnant, { id: 1, prenom: 'Bruno' });
    assert.deepEqual(
      resultat.joueurs.map((joueur) => joueur.points),
      [0, 3],
    );
  });

  it('nulle : personne ne gagne, personne ne marque', () => {
    const session = figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }));
    const resultat = resultatDeLaPartie(session);

    assert.equal(resultat.comment, 'nulle');
    assert.equal(resultat.gagnant, null);
    assert.deepEqual(
      resultat.joueurs.map((joueur) => joueur.points),
      [0, 0],
    );
  });

  describe('avec l’option « Armageddon »', () => {
    it('nulle : les noirs gagnent et marquent 3 points', () => {
      const session = figer(
        declarerFin(commencee({ armageddon: true }), apres(1_000), { comment: 'nulle' }),
      );
      const resultat = resultatDeLaPartie(session);

      assert.equal(resultat.comment, 'nulle');
      assert.deepEqual(resultat.gagnant, { id: 1, prenom: 'Bruno' });
      assert.deepEqual(
        resultat.joueurs.map((joueur) => joueur.points),
        [0, 3],
      );
    });

    it('sans l’option, une nulle ne rapporte toujours rien', () => {
      const session = figer(
        declarerFin(commencee({ armageddon: false }), apres(1_000), { comment: 'nulle' }),
      );

      assert.equal(resultatDeLaPartie(session).gagnant, null);
      assert.deepEqual(
        resultatDeLaPartie(session).joueurs.map((joueur) => joueur.points),
        [0, 0],
      );
    });

    it('le temps écoulé fait toujours perdre celui dont le temps tombe, noirs compris', () => {
      const session = figer(
        constaterChute(auTourDeBruno({ armageddon: true }), apres(20_000 + 5 * MINUTE)),
      );
      const resultat = resultatDeLaPartie(session);

      assert.equal(resultat.comment, 'temps');
      assert.deepEqual(resultat.gagnant, { id: 0, prenom: 'Léa' });
      assert.deepEqual(
        resultat.joueurs.map((joueur) => joueur.points),
        [3, 0],
      );
    });

    it('mat ou abandon : le vainqueur désigné gagne, même avec les blancs', () => {
      const session = figer(
        declarerFin(auTourDeBruno({ armageddon: true }), apres(25_000), {
          comment: 'mat',
          gagnant: 0,
        }),
      );

      assert.deepEqual(resultatDeLaPartie(session).gagnant, { id: 0, prenom: 'Léa' });
    });
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => resultatDeLaPartie(commencee()));
  });
});
