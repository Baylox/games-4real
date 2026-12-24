import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { effectif } from './effectif';

const filous = { joueursMin: 3, joueursMax: 5 };
const pendule = { joueursMin: 2, joueursMax: 12, enDuel: true };

describe('effectif d’un jeu, sur l’accueil', () => {
  it('annonce les bornes du jeu tant que personne n’est inscrit', () => {
    assert.deepEqual(effectif(filous, 0), { texte: 'De 3 à 5 joueurs', convient: true });
  });

  it('annonce les bornes du jeu quand la tablée convient', () => {
    for (const presents of [3, 4, 5]) {
      assert.deepEqual(effectif(filous, presents), { texte: 'De 3 à 5 joueurs', convient: true });
    }
  });

  it('dit combien de joueurs il manque', () => {
    assert.deepEqual(effectif(filous, 1), {
      texte: 'De 3 à 5 joueurs\u00a0: il en manque 2',
      convient: false,
    });
  });

  it('dit que la tablée est trop nombreuse', () => {
    assert.deepEqual(effectif(filous, 7), {
      texte: 'De 3 à 5 joueurs\u00a0: vous êtes 7',
      convient: false,
    });
  });

  it('dit qu’un duel se joue à deux, même si toute la tablée est là', () => {
    assert.deepEqual(effectif(pendule, 5), {
      texte: 'À deux, l’un contre l’autre',
      convient: true,
    });
    assert.deepEqual(effectif(pendule, 0), {
      texte: 'À deux, l’un contre l’autre',
      convient: true,
    });
    assert.deepEqual(effectif(pendule, 1), {
      texte: 'À deux, l’un contre l’autre\u00a0: il en manque 1',
      convient: false,
    });
  });
});
