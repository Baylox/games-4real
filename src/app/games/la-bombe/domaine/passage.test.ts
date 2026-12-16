import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { horlogeFigee } from './aides-test';
import { DELAI_ENTRE_DEUX_TOUCHERS, joueurSuivant, toucherTropRapproche } from './passage';

describe('passage du téléphone', () => {
  it('passe au voisin, dans l’ordre de la tablée', () => {
    assert.equal(joueurSuivant(0, 4), 1);
    assert.equal(joueurSuivant(1, 4), 2);
    assert.equal(joueurSuivant(2, 4), 3);
  });

  it('revient au premier joueur après le dernier', () => {
    assert.equal(joueurSuivant(3, 4), 0);
    assert.equal(joueurSuivant(11, 12), 0);
  });

  it('fait le tour de la table en autant de passages qu’il y a de joueurs', () => {
    for (let nombre = 3; nombre <= 12; nombre++) {
      const vus: number[] = [];
      let joueur = 0;
      for (let passage = 0; passage < nombre; passage++) {
        vus.push(joueur);
        joueur = joueurSuivant(joueur, nombre);
      }
      assert.equal(joueur, 0);
      assert.equal(new Set(vus).size, nombre);
    }
  });
});

describe('anti double toucher', () => {
  const GESTE = 1_700_000_000_000;

  it('laisse une demi-seconde entre deux touchers', () => {
    assert.equal(DELAI_ENTRE_DEUX_TOUCHERS, 500);
  });

  it('ignore un toucher dans la demi-seconde qui suit le précédent', () => {
    for (const ecart of [0, 1, 120, 499]) {
      assert.equal(toucherTropRapproche(GESTE, horlogeFigee(GESTE + ecart)), true, String(ecart));
    }
  });

  it('accepte un toucher une demi-seconde plus tard, ou davantage', () => {
    for (const ecart of [500, 501, 2_000, 3_600_000]) {
      assert.equal(toucherTropRapproche(GESTE, horlogeFigee(GESTE + ecart)), false, String(ecart));
    }
  });

  it('ne bloque pas la partie si l’horloge de l’appareil a reculé', () => {
    assert.equal(toucherTropRapproche(GESTE, horlogeFigee(GESTE - 1)), false);
    assert.equal(toucherTropRapproche(GESTE, horlogeFigee(GESTE - 3_600_000)), false);
  });
});
