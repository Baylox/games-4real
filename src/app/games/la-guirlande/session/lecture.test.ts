import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { demarrer, jouerJusquALaFin, jusquALErreurDAlice, jusquAuBilan } from './aides-test';
import { resultatDeLaManche, resultatDeLaPartie } from './lecture';
import { mancheSuivante } from './session';
import type { SessionGuirlande } from './types';

describe('resultatDeLaManche', () => {
  it('donne le dernier en lice et les points de chacun, comme dans l’exemple', () => {
    assert.deepEqual(resultatDeLaManche(jusquAuBilan()), {
      dernier: { id: 1, prenom: 'Bruno' },
      longueur: 4,
      joueurs: [
        { id: 0, prenom: 'Alice', justes: 1, bonus: 0, points: 1 },
        { id: 1, prenom: 'Bruno', justes: 4, bonus: 3, points: 7 },
        { id: 2, prenom: 'Chloé', justes: 4, bonus: 0, points: 4 },
      ],
      derniere: false,
    });
  });

  it('ne se lit que sur l’écran du bilan', () => {
    assert.throws(() => resultatDeLaManche(jusquALErreurDAlice()));
  });
});

describe('resultatDeLaPartie', () => {
  it('cumule les manches et désigne qui a le plus de points', () => {
    let session: SessionGuirlande = figer(mancheSuivante(jusquAuBilan()));
    session = jouerJusquALaFin(session);
    const { joueurs } = resultatDeLaPartie(session);

    assert.deepEqual(
      joueurs.map(({ prenom, points, derniersEnLice, gagnant }) => ({
        prenom,
        points,
        derniersEnLice,
        gagnant,
      })),
      [
        // Manche 1 : 1, 7, 4. Manches 2 et 3 éclair, ouvertes par Bruno puis Chloé : +3 chacun.
        { prenom: 'Alice', points: 1, derniersEnLice: 0, gagnant: false },
        { prenom: 'Bruno', points: 10, derniersEnLice: 2, gagnant: true },
        { prenom: 'Chloé', points: 7, derniersEnLice: 1, gagnant: false },
      ],
    );
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => resultatDeLaPartie(demarrer()));
  });
});
