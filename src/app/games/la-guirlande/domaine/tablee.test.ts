import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { joueurQuiOuvre, joueurSuivantEnLice, nombreEnLice } from './tablee';

describe('qui ouvre la manche', () => {
  it('change à chaque manche, en suivant la tablée', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((manche) => joueurQuiOuvre(manche, 3)),
      [0, 1, 2, 0, 1],
    );
    assert.deepEqual(
      [1, 2, 3].map((manche) => joueurQuiOuvre(manche, 12)),
      [0, 1, 2],
    );
  });
});

describe('joueur suivant en lice', () => {
  it('passe au voisin dans l’ordre de la tablée, et revient au premier après le dernier', () => {
    const tous = [true, true, true];
    assert.equal(joueurSuivantEnLice(0, tous), 1);
    assert.equal(joueurSuivantEnLice(1, tous), 2);
    assert.equal(joueurSuivantEnLice(2, tous), 0);
  });

  it('saute les joueurs éliminés de la manche', () => {
    assert.equal(joueurSuivantEnLice(0, [true, false, true]), 2);
    assert.equal(joueurSuivantEnLice(2, [true, false, true]), 0);
    assert.equal(joueurSuivantEnLice(3, [false, true, false, false]), 1);
  });

  it('part du joueur donné même s’il vient d’être éliminé', () => {
    assert.equal(joueurSuivantEnLice(0, [false, true, true]), 1);
    assert.equal(joueurSuivantEnLice(1, [true, false, true, true]), 2);
  });

  it('compte les joueurs encore en lice', () => {
    assert.equal(nombreEnLice([true, false, true]), 2);
    assert.equal(nombreEnLice([false, false, true]), 1);
  });
});
