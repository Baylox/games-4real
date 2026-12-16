import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer, prenoms } from '../domaine/aides-test';
import { demarrer, jouerJusquALaFin, jouerLaManche, mancheDeLExemple } from './aides-test';
import { resultatDeLaManche, resultatDeLaPartie } from './lecture';
import { mancheSuivante } from './session';

describe('resultatDeLaManche', () => {
  it('donne le temps, l’écart, le rang et les points de chacun, comme dans l’exemple', () => {
    assert.deepEqual(resultatDeLaManche(mancheDeLExemple()), {
      cible: 10,
      joueurs: [
        { id: 0, prenom: 'Alice', temps: 962, ecart: 38, rang: 2, points: 2, pile: false },
        { id: 1, prenom: 'Bruno', temps: 1_041, ecart: 41, rang: 3, points: 1, pile: false },
        { id: 2, prenom: 'Chloé', temps: 1_008, ecart: 8, rang: 1, points: 3, pile: false },
      ],
      premiers: [{ id: 2, prenom: 'Chloé' }],
      derniere: false,
    });
  });

  it('donne tous les ex æquo au premier rang, et les « pile »', () => {
    const session = jouerLaManche(demarrer({ prenoms: prenoms(4) }), 10_000, 9_000, 10_000, 9_500);
    const resultat = resultatDeLaManche(session);

    assert.deepEqual(
      resultat.joueurs.map(({ rang, points, pile }) => ({ rang, points, pile })),
      [
        { rang: 1, points: 6, pile: true },
        { rang: 4, points: 0, pile: false },
        { rang: 1, points: 6, pile: true },
        { rang: 3, points: 1, pile: false },
      ],
    );
    assert.deepEqual(resultat.premiers, [
      { id: 0, prenom: 'Alice' },
      { id: 2, prenom: 'Chloé' },
    ]);
  });

  it('change de cible à chaque manche', () => {
    let session = figer(mancheSuivante(mancheDeLExemple()));
    session = jouerLaManche(session, 15_000, 1_000, 2_000);
    assert.equal(resultatDeLaManche(session).cible, 15);
    assert.equal(resultatDeLaManche(session).joueurs[0].pile, true);
  });

  it('ne se lit que sur l’écran de la révélation', () => {
    assert.throws(() => resultatDeLaManche(demarrer()));
  });
});

describe('resultatDeLaPartie', () => {
  it('cumule les manches, compte les « pile » et désigne qui a le plus de points', () => {
    const session = jouerJusquALaFin(figer(mancheSuivante(mancheDeLExemple())));
    const { joueurs } = resultatDeLaPartie(session);

    // Manche 1 : 2, 1, 3. Manches 2 et 3 : Alice 1 s, Bruno 2 s, Chloé 3 s, soit 1, 2, 3.
    assert.deepEqual(joueurs, [
      { id: 0, prenom: 'Alice', points: 4, piles: 0, gagnant: false },
      { id: 1, prenom: 'Bruno', points: 5, piles: 0, gagnant: false },
      { id: 2, prenom: 'Chloé', points: 9, piles: 0, gagnant: true },
    ]);
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => resultatDeLaPartie(demarrer()));
  });
});
