import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import {
  apres,
  auTourDeBruno,
  commencee,
  fragileAuTourDeLea,
  LEA,
  MINUTE,
  PAPI,
} from './aides-test';
import { resultatDeLaPartie } from './lecture';
import { constaterChute, declarerFin, declarerPrise } from './session';

describe('resultatDeLaPartie', () => {
  it('paire prise : Léa gagne, marque 3 points, et les deux paires sont révélées', () => {
    const session = figer(declarerPrise(fragileAuTourDeLea(), LEA, 'fou', apres(4_000)));

    assert.deepEqual(resultatDeLaPartie(session), {
      comment: 'paire',
      gagnant: { id: LEA, prenom: 'Léa' },
      joueurs: [
        { id: LEA, prenom: 'Léa', camp: 'blancs', paire: 'tour', restant: 5 * MINUTE, points: 3 },
        { id: PAPI, prenom: 'Bruno', camp: 'noirs', paire: 'fou', restant: 5 * MINUTE, points: 0 },
      ],
    });
  });

  it('temps tombé ou mat : le vainqueur marque 3 points', () => {
    const auTemps = figer(
      constaterChute(
        auTourDeBruno({ avecPendule: true, minutes: [15, 5] }),
        apres(20_000 + 5 * MINUTE),
      ),
    );
    assert.equal(resultatDeLaPartie(auTemps).comment, 'temps');
    assert.deepEqual(
      resultatDeLaPartie(auTemps).joueurs.map((joueur) => joueur.points),
      [3, 0],
    );

    const mat = figer(declarerFin(auTourDeBruno(), apres(25_000), { comment: 'mat', gagnant: 1 }));
    assert.deepEqual(resultatDeLaPartie(mat).gagnant, { id: PAPI, prenom: 'Bruno' });
    assert.deepEqual(
      resultatDeLaPartie(mat).joueurs.map((joueur) => joueur.points),
      [0, 3],
    );
  });

  it('nulle : personne ne gagne, personne ne marque', () => {
    const resultat = resultatDeLaPartie(
      figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' })),
    );

    assert.equal(resultat.gagnant, null);
    assert.deepEqual(
      resultat.joueurs.map((joueur) => joueur.points),
      [0, 0],
    );
  });

  it('ne se lit qu’à la fin de la partie, pour ne rien révéler avant', () => {
    assert.throws(() => resultatDeLaPartie(commencee()));
  });
});
