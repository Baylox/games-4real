import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { horlogeFigee } from './aides-test';
import { DUREE_INDICE_EN_SECONDES, tempsDeParole } from './chrono-indice';

describe('indices chronométrés', () => {
  const DEBUT = 1_700_000_000_000;

  it('donne 10 secondes à chacun pour son indice', () => {
    assert.equal(DUREE_INDICE_EN_SECONDES, 10);
    assert.deepEqual(tempsDeParole(DEBUT, horlogeFigee(DEBUT)), { restantes: 10, depassement: 0 });
  });

  it('décompte seconde par seconde, une seconde entamée restant affichée', () => {
    assert.deepEqual(tempsDeParole(DEBUT, horlogeFigee(DEBUT + 1)), { restantes: 10, depassement: 0 });
    assert.deepEqual(tempsDeParole(DEBUT, horlogeFigee(DEBUT + 3_200)), { restantes: 7, depassement: 0 });
    assert.deepEqual(tempsDeParole(DEBUT, horlogeFigee(DEBUT + 9_999)), { restantes: 1, depassement: 0 });
  });

  it('s’arrête à zéro au bout de 10 secondes, puis compte le dépassement en secondes pleines', () => {
    assert.deepEqual(tempsDeParole(DEBUT, horlogeFigee(DEBUT + 10_000)), { restantes: 0, depassement: 0 });
    assert.deepEqual(tempsDeParole(DEBUT, horlogeFigee(DEBUT + 10_999)), { restantes: 0, depassement: 0 });
    assert.deepEqual(tempsDeParole(DEBUT, horlogeFigee(DEBUT + 13_400)), { restantes: 0, depassement: 3 });
  });

  it('donne tout le temps si l’horloge a reculé', () => {
    assert.deepEqual(tempsDeParole(DEBUT, horlogeFigee(DEBUT - 5_000)), { restantes: 10, depassement: 0 });
  });
});
