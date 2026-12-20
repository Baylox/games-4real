import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toujours } from './aides-test';
import { estPiece, PIECES, tirerPiece, tirerUneAutrePiece } from './de';
import type { Piece } from './types';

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
    assert.equal(tirerUneAutrePiece(toujours(0), ['pion']), 'cavalier');
    assert.equal(tirerUneAutrePiece(toujours(0), ['tour']), 'pion');
    assert.equal(tirerUneAutrePiece(toujours(0.5), ['tour']), 'fou');
    assert.equal(tirerUneAutrePiece(toujours(0.999_999), ['roi']), 'dame');
    for (const exclue of PIECES) {
      for (const valeur of [-0.5, 0, 0.2, 0.4, 0.6, 0.8, 0.999_999, 1, Number.NaN]) {
        const piece = tirerUneAutrePiece(toujours(valeur), [exclue]);
        assert.ok(estPiece(piece), `${exclue} ${valeur}`);
        assert.notEqual(piece, exclue, `${exclue} ${valeur}`);
      }
    }
  });

  it('relancé encore, ne redonne aucune des pièces déjà écartées', () => {
    const ecartees: readonly Piece[] = ['tour', 'fou'];
    assert.equal(tirerUneAutrePiece(toujours(0), ecartees), 'pion');
    assert.equal(tirerUneAutrePiece(toujours(0.5), ecartees), 'dame');
    assert.equal(tirerUneAutrePiece(toujours(0.999_999), ecartees), 'roi');
    for (const valeur of [-0.5, 0, 0.1, 0.3, 0.5, 0.7, 0.9, 0.999_999, 1, Number.NaN]) {
      const piece = tirerUneAutrePiece(toujours(valeur), ecartees);
      assert.ok(estPiece(piece), String(valeur));
      assert.ok(!ecartees.includes(piece), String(valeur));
    }
  });

  it('cinq pièces écartées : la relance donne d’office la sixième', () => {
    for (const restante of PIECES) {
      const ecartees = PIECES.filter((piece) => piece !== restante);
      for (const valeur of [0, 0.5, 0.999_999]) {
        assert.equal(tirerUneAutrePiece(toujours(valeur), ecartees), restante);
      }
    }
  });

  it('les six pièces écartées : plus rien à tirer', () => {
    assert.equal(tirerUneAutrePiece(toujours(0.5), PIECES), null);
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
