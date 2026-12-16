import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classement, type Scores } from '../core/scores/scores';
import { libelleDeLaMarche, repartirSurLePodium } from './marches';

const podiumDe = (scores: Scores) => repartirSurLePodium(classement(scores));

/** Chaque marche résumée en « rang : prénoms (points) », pour des attentes lisibles. */
const resumer = (scores: Scores): string[] =>
  podiumDe(scores).marches.map(
    (marche) =>
      `${marche.rang} : ${marche.joueurs.map((joueur) => joueur.prenom).join(', ')} (${marche.points})`,
  );

const suiteDe = (scores: Scores): string[] =>
  podiumDe(scores).suite.map((ligne) => `${ligne.rang}. ${ligne.prenom}`);

describe('repartirSurLePodium', () => {
  it('place les trois premiers rangs sur les marches 1, 2 et 3, dans cet ordre', () => {
    const scores = [
      { prenom: 'Chloé', points: 2 },
      { prenom: 'Alice', points: 9 },
      { prenom: 'Bruno', points: 5 },
    ];

    assert.deepEqual(resumer(scores), ['1 : Alice (9)', '2 : Bruno (5)', '3 : Chloé (2)']);
    assert.deepEqual(suiteDe(scores), []);
  });

  it('range le quatrième rang et les suivants dans la suite du classement', () => {
    const scores = [
      { prenom: 'Alice', points: 9 },
      { prenom: 'Bruno', points: 5 },
      { prenom: 'Chloé', points: 4 },
      { prenom: 'David', points: 2 },
      { prenom: 'Emma', points: 0 },
    ];

    assert.deepEqual(resumer(scores), ['1 : Alice (9)', '2 : Bruno (5)', '3 : Chloé (4)']);
    assert.deepEqual(suiteDe(scores), ['4. David', '5. Emma']);
  });

  it('fait partager la première marche à deux premiers ex æquo, puis passe au troisième rang', () => {
    const scores = [
      { prenom: 'Bruno', points: 7 },
      { prenom: 'Alice', points: 7 },
      { prenom: 'Chloé', points: 3 },
      { prenom: 'David', points: 1 },
    ];

    assert.deepEqual(resumer(scores), ['1 : Alice, Bruno (7)', '3 : Chloé (3)']);
    assert.deepEqual(suiteDe(scores), ['4. David']);
  });

  it('fait partager la deuxième marche à deux deuxièmes ex æquo, sans troisième marche', () => {
    const scores = [
      { prenom: 'Alice', points: 7 },
      { prenom: 'Bruno', points: 3 },
      { prenom: 'Chloé', points: 3 },
      { prenom: 'David', points: 1 },
    ];

    assert.deepEqual(resumer(scores), ['1 : Alice (7)', '2 : Bruno, Chloé (3)']);
    assert.deepEqual(suiteDe(scores), ['4. David']);
  });

  it('garde sur la troisième marche tous les troisièmes ex æquo, même nombreux', () => {
    const scores = [
      { prenom: 'Alice', points: 7 },
      { prenom: 'Bruno', points: 5 },
      { prenom: 'Chloé', points: 3 },
      { prenom: 'David', points: 3 },
      { prenom: 'Emma', points: 3 },
      { prenom: 'Fanny', points: 1 },
    ];

    assert.deepEqual(resumer(scores), [
      '1 : Alice (7)',
      '2 : Bruno (5)',
      '3 : Chloé, David, Emma (3)',
    ]);
    assert.deepEqual(suiteDe(scores), ['6. Fanny']);
  });

  it('ne garde que la première marche quand trois joueurs ou plus sont premiers ex æquo', () => {
    const scores = [
      { prenom: 'Alice', points: 4 },
      { prenom: 'Bruno', points: 4 },
      { prenom: 'Chloé', points: 4 },
      { prenom: 'David', points: 2 },
    ];

    assert.deepEqual(resumer(scores), ['1 : Alice, Bruno, Chloé (4)']);
    assert.deepEqual(suiteDe(scores), ['4. David']);
  });

  it('n’affiche que les marches occupées quand il y a moins de trois joueurs', () => {
    assert.deepEqual(resumer([{ prenom: 'Alice', points: 4 }]), ['1 : Alice (4)']);
    assert.deepEqual(
      resumer([
        { prenom: 'Alice', points: 4 },
        { prenom: 'Bruno', points: 1 },
      ]),
      ['1 : Alice (4)', '2 : Bruno (1)'],
    );
  });

  it('donne un podium vide pour un classement vide', () => {
    assert.deepEqual(podiumDe([]), { marches: [], suite: [] });
  });

  it('conserve tel quel ce que portent les lignes du classement', () => {
    const lignes = [
      { rang: 1, prenom: 'Alice', points: 4, teinte: 'or' },
      { rang: 4, prenom: 'Bruno', points: 1, teinte: 'sapin' },
    ];

    const podium = repartirSurLePodium(lignes);

    assert.equal(podium.marches[0].joueurs[0], lignes[0]);
    assert.equal(podium.suite[0], lignes[1]);
  });
});

describe('libelleDeLaMarche', () => {
  it('nomme la place et les points d’un joueur seul sur sa marche', () => {
    assert.equal(libelleDeLaMarche(1, 1, 9), '1re place, 9 points');
    assert.equal(libelleDeLaMarche(2, 1, 1), '2e place, 1 point');
    assert.equal(libelleDeLaMarche(3, 1, 0), '3e place, 0 point');
  });

  it('signale les ex æquo quand la marche est partagée', () => {
    assert.equal(libelleDeLaMarche(1, 2, 7), '1re place ex æquo, 7 points');
    assert.equal(libelleDeLaMarche(3, 4, 3), '3e place ex æquo, 3 points');
  });
});
