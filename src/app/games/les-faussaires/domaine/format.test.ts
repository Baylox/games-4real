import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatDe } from './format';

describe('le format de la partie, selon le nombre de joueurs', () => {
  it('à 4, un seul faussaire, deux nuits, et une seule accusation à la fin', () => {
    assert.deepEqual(formatDe(4), {
      nombreDeFaussaires: 1,
      nuits: 2,
      erreursPourPerdre: 1,
      accusation: 'fin',
      vote: 'doigt',
    });
  });

  it('à 5, deux faussaires, une accusation par jour, le vote au doigt', () => {
    assert.deepEqual(formatDe(5), {
      nombreDeFaussaires: 2,
      nuits: 3,
      erreursPourPerdre: 2,
      accusation: 'chaque-jour',
      vote: 'doigt',
    });
  });

  it('de 6 à 10, deux faussaires et le vote secret sur le téléphone', () => {
    for (let nombre = 6; nombre <= 10; nombre++) {
      assert.deepEqual(formatDe(nombre), {
        nombreDeFaussaires: 2,
        nuits: 3,
        erreursPourPerdre: 2,
        accusation: 'chaque-jour',
        vote: 'telephone',
      });
    }
  });
});
