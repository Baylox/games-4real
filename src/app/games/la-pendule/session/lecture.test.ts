import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { apres, auTourDePapi, commencee, MINUTE } from './aides-test';
import { resultatDeLaPartie } from './lecture';
import { constaterChute, declarerFin } from './session';

describe('resultatDeLaPartie', () => {
  it('Papi perd au temps : Léa gagne au temps et marque 3 points', () => {
    const session = figer(constaterChute(auTourDePapi(), apres(20_000 + 5 * MINUTE)));

    assert.deepEqual(resultatDeLaPartie(session), {
      comment: 'temps',
      gagnant: { id: 0, prenom: 'Léa' },
      joueurs: [
        { id: 0, prenom: 'Léa', camp: 'blancs', restant: 15 * MINUTE - 20_000, points: 3 },
        { id: 1, prenom: 'Papi', camp: 'noirs', restant: 0, points: 0 },
      ],
    });
  });

  it('mat ou abandon : le vainqueur désigné marque 3 points', () => {
    const session = figer(
      declarerFin(auTourDePapi(), apres(25_000), { comment: 'mat', gagnant: 1 }),
    );
    const resultat = resultatDeLaPartie(session);

    assert.equal(resultat.comment, 'mat');
    assert.deepEqual(resultat.gagnant, { id: 1, prenom: 'Papi' });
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

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => resultatDeLaPartie(commencee()));
  });
});
