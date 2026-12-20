import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toujours } from './aides-test';
import { estPiece, PIECES, tirerPiece, tirerUneAutrePiece } from './de';

describe('le dé des pièces', () => {
  it('a six faces : pion, cavalier, fou, tour, dame et roi', () => {
    assert.deepEqual(PIECES, ['pion', 'cavalier', 'fou', 'tour', 'dame', 'roi']);
  });

  it('suit le hasard injecté, une chance sur six pour chaque pièce', () => {
    assert.equal(tirerPiece(toujours(0)), 'pion');
    assert.equal(tirerPiece(toujours(0.17)), 'cavalier');
    assert.equal(tirerPiece(toujours(0.34)), 'fou');
    assert.equal(tirerPiece(toujours(0.5)), 'tour');
    assert.equal(tirerPiece(toujours(0.67)), 'dame');
    assert.equal(tirerPiece(toujours(0.999_999)), 'roi');
  });

  it('rend toujours l’une des six pièces, même d’un hasard hors bornes', () => {
    for (const valeur of [-0.5, 1, 1.5, Number.NaN]) {
      assert.ok(PIECES.includes(tirerPiece(toujours(valeur))), String(valeur));
    }
    for (let i = 0; i < 200; i += 1) {
      assert.ok(PIECES.includes(tirerPiece(Math.random)));
    }
  });

  it('relancé, tire une autre pièce que celle qui ne pouvait pas bouger, une chance sur cinq chacune', () => {
    assert.equal(tirerUneAutrePiece(toujours(0), 'pion'), 'cavalier');
    assert.equal(tirerUneAutrePiece(toujours(0), 'tour'), 'pion');
    assert.equal(tirerUneAutrePiece(toujours(0.5), 'tour'), 'fou');
    assert.equal(tirerUneAutrePiece(toujours(0.999_999), 'roi'), 'dame');
    for (const exclue of PIECES) {
      for (const valeur of [-0.5, 0, 0.2, 0.4, 0.6, 0.8, 0.999_999, 1, Number.NaN]) {
        const piece = tirerUneAutrePiece(toujours(valeur), exclue);
        assert.ok(PIECES.includes(piece), `${exclue} ${valeur}`);
        assert.notEqual(piece, exclue, `${exclue} ${valeur}`);
      }
    }
  });

  it('reconnaît ses pièces, et refuse le reste', () => {
    for (const piece of PIECES) {
      assert.equal(estPiece(piece), true);
    }
    for (const autre of ['reine', 'Pion', '', null, 3, undefined]) {
      assert.equal(estPiece(autre), false, String(autre));
    }
  });
});
