import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formaterPoints } from './format';

describe('formaterPoints', () => {
  it('accorde « point » à la française : 0 point, 1 point, 2 points', () => {
    assert.equal(formaterPoints(0), '0 point');
    assert.equal(formaterPoints(1), '1 point');
    assert.equal(formaterPoints(2), '2 points');
    assert.equal(formaterPoints(14), '14 points');
  });
});
