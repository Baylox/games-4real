import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { innocentsRequis, meilleursBluffs, verdict } from './verdict';
import type { Paire } from './types';

/** Cinq joueurs, les complices sont 1 et 4. */
const COMPLICES: Paire = [1, 4];
const JUSTE: Paire = [1, 4];

describe('combien d’innocents pour démasquer les complices', () => {
  it('deux jusqu’à 6 joueurs, trois à partir de 7', () => {
    assert.deepEqual([4, 5, 6, 7, 8, 9, 10].map(innocentsRequis), [2, 2, 2, 3, 3, 3, 3]);
  });
});

describe('le verdict', () => {
  it('les complices gagnent s’ils se trouvent et qu’un seul innocent les a vus', () => {
    assert.deepEqual(verdict(COMPLICES, [JUSTE, JUSTE, [0, 1], [2, 4], [4, 1]]), {
      vainqueur: 'complices',
      seSontTrouves: true,
      temoins: [0],
      requis: 2,
    });
  });

  it('les innocents gagnent dès que deux d’entre eux ont trouvé la paire', () => {
    const { vainqueur, seSontTrouves, temoins } = verdict(COMPLICES, [
      JUSTE,
      JUSTE,
      JUSTE,
      [0, 2],
      JUSTE,
    ]);
    assert.equal(vainqueur, 'innocents');
    assert.equal(seSontTrouves, true);
    assert.deepEqual(temoins, [0, 2]);
  });

  it('les innocents gagnent si un seul des complices se trompe de partenaire', () => {
    const resultat = verdict(COMPLICES, [[2, 3], [1, 2], [0, 3], [0, 1], JUSTE]);
    assert.equal(resultat.vainqueur, 'innocents');
    assert.equal(resultat.seSontTrouves, false);
    assert.deepEqual(resultat.temoins, []);
  });

  it('un complice doit toucher son propre prénom et celui de l’autre, pas deux suspects', () => {
    assert.equal(verdict(COMPLICES, [[2, 3], [4, 2], [0, 3], [0, 1], JUSTE]).seSontTrouves, false);
  });
});

describe('les meilleurs bluffs', () => {
  it('un innocent pris pour un complice par un complice passe avant tout', () => {
    // 2 trompe le complice 1 ; 3 est soupçonné par deux innocents.
    const votes: Paire[] = [[1, 3], [1, 2], [0, 3], [0, 1], JUSTE];
    assert.deepEqual(meilleursBluffs(COMPLICES, votes), [{ joueur: 2, trompes: [1], soupcons: 0 }]);
  });

  it('sinon, l’innocent le plus soupçonné, ex æquo compris', () => {
    assert.deepEqual(meilleursBluffs(COMPLICES, [[1, 3], JUSTE, [0, 3], [0, 2], JUSTE]), [
      { joueur: 0, trompes: [], soupcons: 2 },
      { joueur: 3, trompes: [], soupcons: 2 },
    ]);
  });

  it('ne compte pas un innocent qui touche son propre prénom', () => {
    assert.deepEqual(meilleursBluffs(COMPLICES, [[0, 1], JUSTE, JUSTE, JUSTE, JUSTE]), []);
  });
});
