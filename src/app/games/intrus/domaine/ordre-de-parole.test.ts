import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ordreDeParole } from './ordre-de-parole';
import { construirePartie, copieProfonde, idsEnJeu, pourChaqueGraine } from './aides-test';
import type { Partie } from './types';

function verifierPermutation(partie: Partie, ordre: readonly number[]): void {
  assert.equal(new Set(ordre).size, ordre.length, 'un joueur apparaît deux fois');
  assert.deepEqual([...ordre].sort((a, b) => a - b), idsEnJeu(partie));
}

describe('ordreDeParole', () => {
  it('contient chaque joueur en jeu exactement une fois (ids des joueurs)', () => {
    const partie = construirePartie({ roles: ['civil', 'civil', 'intrus', 'civil', 'civil', 'civil'] });
    pourChaqueGraine((alea) => verifierPermutation(partie, ordreDeParole(partie, alea)));
  });

  it('exclut les joueurs éliminés', () => {
    const partie = construirePartie({
      roles: ['civil', 'civil', 'intrus', 'civil', 'intrus', 'civil', 'sans-mot'],
      elimines: [1, 4],
    });
    pourChaqueGraine((alea) => {
      const ordre = ordreDeParole(partie, alea);
      verifierPermutation(partie, ordre);
      assert.ok(!ordre.includes(1) && !ordre.includes(4));
    });
  });

  it('ne fait jamais parler le joueur sans mot en premier', () => {
    const partie = construirePartie({ roles: ['sans-mot', 'civil', 'intrus', 'civil', 'civil'] });
    pourChaqueGraine((alea) => {
      const ordre = ordreDeParole(partie, alea);
      verifierPermutation(partie, ordre);
      assert.notEqual(ordre[0], 0);
    });
  });

  it('laisse le joueur sans mot parler à n’importe quelle autre position', () => {
    const partie = construirePartie({ roles: ['civil', 'sans-mot', 'intrus', 'civil', 'civil'] });
    const positions = new Set<number>();
    pourChaqueGraine((alea) => positions.add(ordreDeParole(partie, alea).indexOf(1)));
    assert.deepEqual([...positions].sort(), [1, 2, 3, 4]);
  });

  it('varie selon le hasard : chaque joueur peut parler en premier', () => {
    const partie = construirePartie({ roles: ['civil', 'civil', 'intrus', 'civil', 'civil'] });
    const premiers = new Set<number>();
    pourChaqueGraine((alea) => premiers.add(ordreDeParole(partie, alea)[0]));
    assert.deepEqual([...premiers].sort(), [0, 1, 2, 3, 4]);
  });

  it('fait parler le provocateur comme un civil, à n’importe quelle position, première comprise', () => {
    const partie = construirePartie({ roles: ['civil', 'sans-mot', 'intrus', 'dindon', 'civil', 'civil'] });
    const positions = new Set<number>();
    pourChaqueGraine((alea) => {
      const ordre = ordreDeParole(partie, alea);
      verifierPermutation(partie, ordre);
      positions.add(ordre.indexOf(3));
    });
    assert.deepEqual([...positions].sort(), [0, 1, 2, 3, 4, 5]);
  });

  it('ne modifie pas la partie', () => {
    const partie = construirePartie({ roles: ['sans-mot', 'civil', 'intrus', 'civil', 'civil'], elimines: [3] });
    const avant = copieProfonde(partie);
    pourChaqueGraine((alea) => ordreDeParole(partie, alea));
    assert.deepEqual(partie, avant);
  });
});
