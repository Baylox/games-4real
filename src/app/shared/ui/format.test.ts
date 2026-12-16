import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { detaillerTablee, formaterJoueurs, formaterPoints, listerPrenoms } from './format';

describe('formaterPoints', () => {
  it('accorde « point » à la française : 0 point, 1 point, 2 points', () => {
    assert.equal(formaterPoints(0), '0 point');
    assert.equal(formaterPoints(1), '1 point');
    assert.equal(formaterPoints(2), '2 points');
    assert.equal(formaterPoints(14), '14 points');
  });
});

describe('formaterJoueurs', () => {
  it('accorde « joueur » au nombre', () => {
    assert.equal(formaterJoueurs(1), '1 joueur');
    assert.equal(formaterJoueurs(2), '2 joueurs');
    assert.equal(formaterJoueurs(12), '12 joueurs');
  });
});

describe('listerPrenoms', () => {
  it('relie les prénoms par des virgules et un « et » final', () => {
    assert.equal(listerPrenoms([]), '');
    assert.equal(listerPrenoms(['Alice']), 'Alice');
    assert.equal(listerPrenoms(['Alice', 'Bruno']), 'Alice et Bruno');
    assert.equal(listerPrenoms(['Alice', 'Bruno', 'Chloé']), 'Alice, Bruno et Chloé');
  });
});

describe('detaillerTablee', () => {
  it('relie les prénoms comme listerPrenoms : virgules, puis « et » avant le dernier', () => {
    assert.deepEqual(detaillerTablee([], []), []);
    assert.deepEqual(detaillerTablee(['Alice'], []), [
      { prenom: 'Alice', enPause: false, liaison: '' },
    ]);
    assert.deepEqual(detaillerTablee(['Alice', 'Bruno', 'Chloé'], []), [
      { prenom: 'Alice', enPause: false, liaison: '' },
      { prenom: 'Bruno', enPause: false, liaison: ', ' },
      { prenom: 'Chloé', enPause: false, liaison: ' et ' },
    ]);
  });

  it('garde chacun à sa place et signale les joueurs en pause', () => {
    const tablee = detaillerTablee(['Alice', 'Bruno', 'Chloé'], ['bruno']);
    assert.deepEqual(
      tablee.map(({ prenom, enPause }) => [prenom, enPause]),
      [
        ['Alice', false],
        ['Bruno', true],
        ['Chloé', false],
      ],
    );
  });
});
