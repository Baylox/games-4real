import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer, prenoms } from '../domaine/aides-test';
import {
  demarrer,
  demarrerUneAnciennePartie,
  jouerJusquALaFin,
  jouerLaManche,
  mancheDeLExemple,
} from './aides-test';
import { cibleEnCours, resultatDeLaManche, resultatDeLaPartie } from './lecture';
import { mancheSuivante } from './session';
import type { SessionChrono } from './types';

/** Toutes les manches d'une partie de trois joueurs, chacun avec la même durée à chaque manche. */
function jouerChaqueMancheAvec(...durees: number[]): SessionChrono {
  let session = demarrer();
  while (session.etape.phase !== 'fin') {
    session = figer(mancheSuivante(jouerLaManche(session, ...durees)));
  }
  return session;
}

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

  it('garde 6 secondes dans une partie enregistrée avec l’ancienne série « petits »', () => {
    const session = jouerLaManche(
      demarrerUneAnciennePartie('petits', { prenoms: ['Léo', 'Alice', 'Bruno'] }),
      6_400,
      5_100,
      7_200,
    );
    const resultat = resultatDeLaManche(session);

    assert.equal(cibleEnCours(session), 6);
    assert.equal(resultat.cible, 6);
    assert.deepEqual(
      resultat.joueurs.map(({ prenom, ecart, points }) => ({ prenom, ecart, points })),
      [
        { prenom: 'Léo', ecart: 40, points: 3 },
        { prenom: 'Alice', ecart: 90, points: 2 },
        { prenom: 'Bruno', ecart: 120, points: 1 },
      ],
    );
  });

  it('garde 8 secondes à la deuxième manche d’une partie enregistrée avec la série « petits »', () => {
    let session = demarrerUneAnciennePartie('petits');
    session = figer(mancheSuivante(jouerLaManche(session, 1_000, 2_000, 3_000)));
    session = jouerLaManche(session, 8_000, 1_000, 2_000);
    assert.equal(resultatDeLaManche(session).cible, 8);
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

  it('compte chaque manche avec les cibles d’une partie enregistrée avec la série « petits »', () => {
    // Cibles 6, 8, 10 : Chloé pile à chaque manche, Alice à 1 s, Bruno à 2 s.
    let session = demarrerUneAnciennePartie('petits');
    for (const cible of [6_000, 8_000, 10_000]) {
      session = jouerLaManche(session, cible - 1_000, cible + 2_000, cible);
      session = figer(mancheSuivante(session));
    }
    assert.deepEqual(
      resultatDeLaPartie(session).joueurs.map(({ points, piles }) => ({ points, piles })),
      [
        { points: 6, piles: 0 },
        { points: 3, piles: 0 },
        { points: 18, piles: 3 },
      ],
    );
  });

  it('désigne tous les ex æquo en tête, et pas les autres', () => {
    // À chaque manche, Alice et Bruno s'arrêtent à 1 s, Chloé à 0,5 s : la plus loin.
    const session = jouerChaqueMancheAvec(1_000, 1_000, 500);

    assert.deepEqual(
      resultatDeLaPartie(session).joueurs.map(({ prenom, points, gagnant }) => ({
        prenom,
        points,
        gagnant,
      })),
      [
        { prenom: 'Alice', points: 9, gagnant: true },
        { prenom: 'Bruno', points: 9, gagnant: true },
        { prenom: 'Chloé', points: 3, gagnant: false },
      ],
    );
  });

  it('désigne tout le monde en cas d’égalité parfaite', () => {
    const { joueurs } = resultatDeLaPartie(jouerChaqueMancheAvec(1_000, 1_000, 1_000));

    assert.deepEqual(
      joueurs.map(({ gagnant }) => gagnant),
      [true, true, true],
    );
    assert.equal(new Set(joueurs.map(({ points }) => points)).size, 1);
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => resultatDeLaPartie(demarrer()));
  });
});

describe('option « Sans dépasser »', () => {
  it('ne classe pas qui a dépassé, comme dans l’issue : Alice 3, Chloé 2, Bruno rien', () => {
    const session = jouerLaManche(demarrer({ sansDepasser: true }), 9_800, 10_050, 9_500);
    const resultat = resultatDeLaManche(session);

    assert.deepEqual(
      resultat.joueurs.map(({ prenom, rang, points }) => ({ prenom, rang, points })),
      [
        { prenom: 'Alice', rang: 1, points: 3 },
        { prenom: 'Bruno', rang: null, points: 0 },
        { prenom: 'Chloé', rang: 2, points: 2 },
      ],
    );
    assert.deepEqual(resultat.premiers, [{ id: 0, prenom: 'Alice' }]);
  });

  it('sans l’option, la même manche se classe comme avant : Bruno le plus proche', () => {
    const session = jouerLaManche(demarrer(), 9_800, 10_050, 9_500);
    assert.deepEqual(
      resultatDeLaManche(session).joueurs.map(({ points }) => points),
      [2, 3, 1],
    );
  });

  it('si tout le monde dépasse, personne ne remporte la manche', () => {
    const session = jouerLaManche(demarrer({ sansDepasser: true }), 10_010, 11_000, 10_500);
    const resultat = resultatDeLaManche(session);

    assert.deepEqual(
      resultat.joueurs.map(({ points }) => points),
      [0, 0, 0],
    );
    assert.deepEqual(resultat.premiers, []);
  });

  it('compte la partie sans les dépassements', () => {
    let session = jouerLaManche(demarrer({ sansDepasser: true }), 9_800, 10_050, 9_500);
    session = jouerJusquALaFin(figer(mancheSuivante(session)));

    // Ensuite, chacun s'arrête à 1, 2 et 3 secondes : sous la cible, Chloé est la plus proche.
    assert.deepEqual(
      resultatDeLaPartie(session).joueurs.map(({ points }) => points),
      [3 + 1 + 1, 0 + 2 + 2, 2 + 3 + 3],
    );
  });
});
