import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { MancheJouee } from './types';
import { dejaGagneeParLaTable, estDemasque, grainsPoses, issueDeLaPartie } from './verdict';

const manche = (...ecarts: number[]): MancheJouee => ({ ecarts, annonces: null });

/** Le joueur 2 pose deux grains ; le joueur 0 en pose un, par maladresse. */
const MANCHES = [manche(1, 1, 6, 2), manche(4, 0, 1, 1), manche(0, 1, 5, 2)];
const SABOTEUR = 2;

describe('les grains posés', () => {
  it('ne comptent que ceux du joueur lui-même', () => {
    assert.equal(grainsPoses(MANCHES, SABOTEUR), 2);
    assert.equal(grainsPoses(MANCHES, 0), 1);
  });
});

describe('la partie gagnée sans vote', () => {
  it('demande deux manches propres : le saboteur ne peut plus en rater deux', () => {
    assert.equal(dejaGagneeParLaTable([manche(1, 1, 0, 2)]), false);
    assert.equal(dejaGagneeParLaTable([manche(1, 1, 0, 2), manche(4, 0, 0, 0)]), false);
    assert.equal(
      dejaGagneeParLaTable([manche(1, 1, 0, 2), manche(4, 0, 0, 0), manche(0, 0, 0, 3)]),
      true,
    );
  });
});

describe('le saboteur démasqué', () => {
  it('l’est s’il a strictement plus de voix que tout autre', () => {
    assert.equal(estDemasque([2, 2, 0, 1], SABOTEUR), true);
  });

  it('ne l’est ni à égalité, ni derrière un autre', () => {
    assert.equal(estDemasque([2, 2, 0, 0], SABOTEUR), false);
    assert.equal(estDemasque([1, 2, 1, 1], SABOTEUR), false);
  });
});

describe('l’issue de la partie', () => {
  it('va au saboteur s’il a posé deux grains sans être démasqué', () => {
    assert.equal(issueDeLaPartie(MANCHES, [2, 2, 0, 0], SABOTEUR), 'echappe');
  });

  it('va à la table si le saboteur est démasqué', () => {
    assert.equal(issueDeLaPartie(MANCHES, [2, 2, 0, 2], SABOTEUR), 'demasque');
  });

  it('va à la table si le saboteur n’a pas posé ses deux grains, même sans une voix contre lui', () => {
    assert.equal(issueDeLaPartie(MANCHES, [1, 2, 1, 1], 0), 'rate');
  });

  it('va à la table après deux manches propres, sans vote', () => {
    assert.equal(issueDeLaPartie([manche(1, 1, 0, 2), manche(1, 0, 0, 0)], [], 1), 'propre');
  });
});
