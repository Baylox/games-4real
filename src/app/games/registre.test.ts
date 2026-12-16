import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  JOUEURS_MAXIMUM as NUMEROS_JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM as NUMEROS_JOUEURS_MINIMUM,
} from './de-1-a-10/domaine/configuration';
import { CLE_SESSION_DE_1_A_10 } from './de-1-a-10/session/cles';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './la-bombe/domaine/configuration';
import { CLE_SESSION_BOMBE } from './la-bombe/session/cles';
import { JEUX, JEUX_DISPONIBLES } from './registre';

describe('registre des jeux', () => {
  it('donne à chaque jeu un identifiant unique, qui sert de route', () => {
    const ids = JEUX.map((jeu) => jeu.id);

    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) {
      assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, id);
    }
  });

  it('propose L’intrus, La bombe et De 1 à 10, dans cet ordre', () => {
    assert.deepEqual(
      JEUX_DISPONIBLES.map((jeu) => jeu.titre),
      ['L’intrus', 'La bombe', 'De 1 à 10'],
    );
  });

  it('n’annonce plus De 1 à 10 parmi les jeux à venir', () => {
    assert.deepEqual(
      JEUX.filter((jeu) => !jeu.disponible).map((jeu) => jeu.titre),
      ['Longueur d’onde', 'Le complice'],
    );
  });

  it('garde chaque partie en cours sous sa propre clé', () => {
    const cles = JEUX_DISPONIBLES.map((jeu) => jeu.cleSession);

    assert.equal(new Set(cles).size, cles.length);
  });

  describe('La bombe', () => {
    const bombe = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'la-bombe');

    it('est disponible, avec sa route chargée à la demande', () => {
      assert.ok(bombe !== undefined);
      assert.equal(typeof bombe.routes, 'function');
    });

    it('annonce le nombre de joueurs que le jeu accepte vraiment', () => {
      assert.equal(bombe?.joueursMin, JOUEURS_MINIMUM);
      assert.equal(bombe?.joueursMax, JOUEURS_MAXIMUM);
    });

    it('retrouve sa partie en cours sous la clé de sa session', () => {
      assert.equal(bombe?.cleSession, CLE_SESSION_BOMBE);
    });

    it('propose de reprendre une partie arrêtée en chemin, pas une partie finie', () => {
      assert.equal(bombe?.partieAReprendre({ etape: { phase: 'meche' } }), true);
      assert.equal(bombe?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(bombe?.partieAReprendre(null), false);
    });
  });

  describe('De 1 à 10', () => {
    const jeu = JEUX_DISPONIBLES.find((candidat) => candidat.id === 'de-1-a-10');

    it('est disponible, avec sa route chargée à la demande', () => {
      assert.ok(jeu !== undefined);
      assert.equal(typeof jeu.routes, 'function');
    });

    it('annonce le nombre de joueurs que le jeu accepte vraiment : de 3 à 10', () => {
      assert.equal(jeu?.joueursMin, NUMEROS_JOUEURS_MINIMUM);
      assert.equal(jeu?.joueursMax, NUMEROS_JOUEURS_MAXIMUM);
      assert.equal(jeu?.joueursMax, 10);
    });

    it('retrouve sa partie en cours sous la clé de sa session', () => {
      assert.equal(jeu?.cleSession, CLE_SESSION_DE_1_A_10);
    });

    it('propose de reprendre une partie arrêtée en chemin, pas une partie finie', () => {
      assert.equal(jeu?.partieAReprendre({ etape: { phase: 'rangement' } }), true);
      assert.equal(jeu?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(jeu?.partieAReprendre(null), false);
    });
  });
});
