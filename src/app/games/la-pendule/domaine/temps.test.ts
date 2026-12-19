import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { enAlerte, formaterPendule, secondeDuBip, SEUIL_ALERTE_EN_MS } from './temps';

describe('l’affichage de la pendule', () => {
  it('montre les minutes et les secondes : « 15:00 », « 4:59 », « 0:10 »', () => {
    assert.equal(formaterPendule(15 * 60_000), '15:00');
    assert.equal(formaterPendule(5 * 60_000), '5:00');
    assert.equal(formaterPendule(4 * 60_000 + 59_000), '4:59');
    assert.equal(formaterPendule(61_000), '1:01');
    assert.equal(formaterPendule(10_000), '0:10');
  });

  it('arrondit à la seconde du dessus : « 0:00 » n’apparaît jamais tant qu’il reste du temps', () => {
    assert.equal(formaterPendule(4 * 60_000 + 59_001), '5:00');
    assert.equal(formaterPendule(10_001), '0:11');
  });

  it('passe aux dixièmes, avec une virgule, sous 10 secondes : « 9,9 », « 3,4 », « 0,0 »', () => {
    assert.equal(formaterPendule(9_999), '9,9');
    assert.equal(formaterPendule(9_000), '9,0');
    assert.equal(formaterPendule(3_450), '3,4');
    assert.equal(formaterPendule(100), '0,1');
    assert.equal(formaterPendule(0), '0,0');
  });

  it('« 0,0 » n’apparaît jamais tant qu’il reste du temps : « 0,1 » jusqu’à la chute', () => {
    assert.equal(formaterPendule(199), '0,1');
    assert.equal(formaterPendule(99), '0,1');
    assert.equal(formaterPendule(50), '0,1');
    assert.equal(formaterPendule(1), '0,1');
    assert.equal(formaterPendule(0), '0,0');
  });

  it('ne montre jamais un temps négatif', () => {
    assert.equal(formaterPendule(-500), '0,0');
  });
});

describe('les 10 dernières secondes', () => {
  it('commencent sous 10 secondes', () => {
    assert.equal(SEUIL_ALERTE_EN_MS, 10_000);
    assert.equal(enAlerte(10_000), false);
    assert.equal(enAlerte(9_999), true);
    assert.equal(enAlerte(0), true);
  });

  it('bipent une fois par seconde : la seconde en cours, de 10 à 1', () => {
    assert.equal(secondeDuBip(10_000), null);
    assert.equal(secondeDuBip(9_999), 10);
    assert.equal(secondeDuBip(9_001), 10);
    assert.equal(secondeDuBip(9_000), 9);
    assert.equal(secondeDuBip(1), 1);
  });

  it('se taisent une fois le temps tombé', () => {
    assert.equal(secondeDuBip(0), null);
    assert.equal(secondeDuBip(-20), null);
  });
});
