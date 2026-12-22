import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { battus, campDe, tirerTaupe, verdict, votants } from './jugement';

describe('camps et jugement', () => {
  it('alterne les camps dans l’ordre de jeu : blancs, noirs, blancs, noirs', () => {
    assert.deepEqual([0, 1, 2, 3].map(campDe), [0, 1, 0, 1]);
  });

  it('tire la taupe parmi les quatre joueurs, jamais un juré', () => {
    assert.deepEqual(
      [0, 0.25, 0.5, 0.75, 0.999].map((valeur) => tirerTaupe(() => valeur)),
      [0, 1, 2, 3, 3],
    );
  });

  it('juge les deux battus ; les vainqueurs puis les jurés votent', () => {
    assert.deepEqual(battus(0), [0, 2]);
    assert.deepEqual(battus(1), [1, 3]);
    assert.deepEqual(votants(0, 4), [1, 3]);
    assert.deepEqual(votants(1, 7), [0, 2, 4, 5, 6]);
  });

  it('démasque la taupe si elle a plus de voix que son partenaire : tous les autres gagnent', () => {
    assert.deepEqual(verdict({ taupe: 2, joueurs: 5, battu: 0, votes: [2, 0, 2] }), {
      sort: 'demasquee',
      gagnants: [0, 1, 3, 4],
    });
  });

  it('laisse filer la taupe à égalité ou avec moins de voix : elle gagne seule', () => {
    for (const votes of [
      [2, 0],
      [0, 0],
    ]) {
      assert.deepEqual(verdict({ taupe: 2, joueurs: 4, battu: 0, votes }), {
        sort: 'echappee',
        gagnants: [2],
      });
    }
  });

  it('fait perdre la taupe dont le camp a gagné : seul son partenaire gagne, quels que soient les votes', () => {
    assert.deepEqual(verdict({ taupe: 1, joueurs: 5, battu: 0, votes: [0, 0, 2] }), {
      sort: 'ratee',
      gagnants: [3],
    });
  });

  it('ne fait gagner personne sur une nulle', () => {
    assert.deepEqual(verdict({ taupe: 1, joueurs: 4, battu: null, votes: [] }), {
      sort: 'nulle',
      gagnants: [],
    });
  });
});
