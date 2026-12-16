import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { horlogeFigee } from './aides-test';
import { DUREES_MINUTEUR, estDureeMinuteur, finDeDiscussion, secondesRestantes } from './minuteur';

describe('minuteur de discussion', () => {
  const DEBUT = 1_700_000_000_000;

  it('propose une, deux ou trois minutes', () => {
    assert.deepEqual(DUREES_MINUTEUR, [1, 2, 3]);
  });

  it('reconnaît ses durées et refuse le reste', () => {
    for (const duree of DUREES_MINUTEUR) {
      assert.equal(estDureeMinuteur(duree), true, String(duree));
    }
    for (const autre of [0, 4, 1.5, '2', true, null, undefined]) {
      assert.equal(estDureeMinuteur(autre), false, String(autre));
    }
  });

  it('fixe la fin de la discussion à partir de l’heure donnée par l’horloge', () => {
    assert.equal(finDeDiscussion(1, horlogeFigee(DEBUT)), DEBUT + 60_000);
    assert.equal(finDeDiscussion(2, horlogeFigee(DEBUT)), DEBUT + 120_000);
    assert.equal(finDeDiscussion(3, horlogeFigee(DEBUT)), DEBUT + 180_000);
  });

  it('donne tout le temps au départ', () => {
    const fin = finDeDiscussion(2, horlogeFigee(DEBUT));

    assert.equal(secondesRestantes(fin, horlogeFigee(DEBUT)), 120);
  });

  it('décompte seconde par seconde, une seconde entamée restant affichée', () => {
    const fin = DEBUT + 120_000;

    assert.equal(secondesRestantes(fin, horlogeFigee(DEBUT + 1)), 120);
    assert.equal(secondesRestantes(fin, horlogeFigee(DEBUT + 1_000)), 119);
    assert.equal(secondesRestantes(fin, horlogeFigee(DEBUT + 30_500)), 90);
    assert.equal(secondesRestantes(fin, horlogeFigee(fin - 1)), 1);
  });

  it('s’arrête à zéro, sans jamais devenir négatif', () => {
    const fin = DEBUT + 60_000;

    assert.equal(secondesRestantes(fin, horlogeFigee(fin)), 0);
    assert.equal(secondesRestantes(fin, horlogeFigee(fin + 3_600_000)), 0);
  });

  it('reprend où il en était quand on relit l’heure plus tard, comme après un rechargement', () => {
    const fin = finDeDiscussion(3, horlogeFigee(DEBUT));

    assert.equal(secondesRestantes(fin, horlogeFigee(DEBUT + 45_000)), 135);
  });
});
