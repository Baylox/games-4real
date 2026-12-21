import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { longueurDuPlusLongSegment } from './mesure';

describe('longueurDuPlusLongSegment', () => {
  it('mesure un mot seul', () => {
    assert.equal(longueurDuPlusLongSegment('Sapin'), 5);
  });

  it('mesure le plus long mot d’une expression, les espaces permettant le retour à la ligne', () => {
    assert.equal(longueurDuPlusLongSegment('Galette des rois'), 7);
    assert.equal(longueurDuPlusLongSegment('Calendrier de l’Avent'), 10);
  });

  it('coupe aussi après les traits d’union', () => {
    assert.equal(longueurDuPlusLongSegment('Mont-Saint-Michel'), 6);
    assert.equal(longueurDuPlusLongSegment('Croque-monsieur'), 8);
  });

  it('renvoie au moins 1', () => {
    assert.equal(longueurDuPlusLongSegment('  '), 1);
  });
});
