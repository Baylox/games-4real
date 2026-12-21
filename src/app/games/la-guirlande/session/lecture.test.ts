import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { demarrer, jouer, jouerJusquALaFin, jusquALErreurDAlice, jusquAuBilan } from './aides-test';
import { resultatDeLaManche, resultatDeLaPartie } from './lecture';
import { continuer, mancheSuivante } from './session';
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

  it('désigne tous les ex æquo en tête, et pas les autres', () => {
    // Manche 1 : Alice accroche « rouge » ; Bruno le rejoue et ajoute « vert » ; Chloé rejoue
    // « rouge » puis se trompe ; Alice rejoue tout et ajoute « or » ; Bruno rejoue « rouge » puis
    // se trompe. Alice reste seule : 2 + 3 = 5, Bruno 2, Chloé 1.
    let session = demarrer();
    session = jouer(session, 'rouge');
    session = jouer(session, 'rouge', 'vert');
    session = figer(continuer(jouer(session, 'rouge', 'bleu')));
    session = jouer(session, 'rouge', 'vert', 'or');
    session = figer(continuer(jouer(session, 'rouge', 'bleu')));
    // Manches 2 et 3 éclair, ouvertes par Bruno puis Chloé : +3 chacun.
    session = jouerJusquALaFin(figer(mancheSuivante(session)));

    assert.deepEqual(
      resultatDeLaPartie(session).joueurs.map(({ prenom, points, gagnant }) => ({
        prenom,
        points,
        gagnant,
      })),
      [
        { prenom: 'Alice', points: 5, gagnant: true },
        { prenom: 'Bruno', points: 5, gagnant: true },
        { prenom: 'Chloé', points: 4, gagnant: false },
      ],
    );
  });

  it('désigne tout le monde en cas d’égalité parfaite', () => {
    // Trois manches éclair : chacun en ouvre une et finit dernier en lice, 3 points chacun.
    const { joueurs } = resultatDeLaPartie(jouerJusquALaFin(demarrer()));

    assert.deepEqual(
      joueurs.map(({ points, gagnant }) => ({ points, gagnant })),
      [
        { points: 3, gagnant: true },
        { points: 3, gagnant: true },
        { points: 3, gagnant: true },
      ],
    );
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => resultatDeLaPartie(demarrer()));
  });
});
