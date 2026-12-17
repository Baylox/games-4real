import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  aJeu,
  deJeu,
  dePrenom,
  detaillerTablee,
  formaterJoueurs,
  formaterPoints,
  listerPrenoms,
} from './format';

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

describe('dePrenom', () => {
  it('garde « de » devant une consonne', () => {
    assert.equal(dePrenom('Bruno'), 'de Bruno');
    assert.equal(dePrenom('Marie-Christine'), 'de Marie-Christine');
  });

  it('élide devant une voyelle, accentuée ou non, quelle que soit la casse', () => {
    assert.equal(dePrenom('Emma'), 'd’Emma');
    assert.equal(dePrenom('alice'), 'd’alice');
    assert.equal(dePrenom('Élise'), 'd’Élise');
    assert.equal(dePrenom('Île'), 'd’Île');
    assert.equal(dePrenom('Octave'), 'd’Octave');
    assert.equal(dePrenom('Ursule'), 'd’Ursule');
  });

  it('élide devant le h des prénoms, qui est muet', () => {
    assert.equal(dePrenom('Hugo'), 'd’Hugo');
    assert.equal(dePrenom('Hélène'), 'd’Hélène');
  });

  it('élide devant un y suivi d’une consonne, pas devant un y suivi d’une voyelle', () => {
    assert.equal(dePrenom('Yves'), 'd’Yves');
    assert.equal(dePrenom('Yvonne'), 'd’Yvonne');
    assert.equal(dePrenom('Yann'), 'de Yann');
    assert.equal(dePrenom('Youssef'), 'de Youssef');
  });

  it('ignore les espaces autour du prénom', () => {
    assert.equal(dePrenom('  Emma '), 'd’Emma');
  });
});

describe('deJeu', () => {
  it('fait précéder le titre du jeu de « de », contracté devant « Le » et « Les »', () => {
    assert.equal(deJeu('L’intrus'), 'de L’intrus');
    assert.equal(deJeu('La bombe'), 'de La bombe');
    assert.equal(deJeu('Le complice'), 'du Complice');
    assert.equal(deJeu('Les devinettes'), 'des Devinettes');
    assert.equal(deJeu('Longueur d’onde'), 'de Longueur d’onde');
  });

  it('élide « de » devant une voyelle : « d’Échec et paire »', () => {
    assert.equal(deJeu('Échec et paire'), 'd’Échec et paire');
  });
});

describe('aJeu', () => {
  it('fait précéder le titre du jeu de « à », contracté devant « Le » et « Les »', () => {
    assert.equal(aJeu('L’intrus'), 'à L’intrus');
    assert.equal(aJeu('La bombe'), 'à La bombe');
    assert.equal(aJeu('Le complice'), 'au Complice');
    assert.equal(aJeu('Les devinettes'), 'aux Devinettes');
    assert.equal(aJeu('La guirlande'), 'à La guirlande');
  });
});
