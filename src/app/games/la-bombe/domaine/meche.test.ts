import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { horlogeFigee, pourChaqueGraine } from './aides-test';
import {
  aExplose,
  DUREE_MAXIMALE_MECHE,
  DUREE_MINIMALE_MECHE,
  heureDExplosion,
  tirerDureeDeMeche,
} from './meche';

describe('mèche de la bombe', () => {
  const ALLUMAGE = 1_700_000_000_000;

  it('brûle entre 20 et 60 secondes', () => {
    assert.equal(DUREE_MINIMALE_MECHE, 20_000);
    assert.equal(DUREE_MAXIMALE_MECHE, 60_000);
  });

  it('tire une durée entière entre les deux bornes, quelle que soit la graine', () => {
    pourChaqueGraine((alea, graine) => {
      for (let tirage = 0; tirage < 20; tirage++) {
        const duree = tirerDureeDeMeche(alea);
        assert.ok(Number.isInteger(duree), `graine ${graine} : ${duree}`);
        assert.ok(duree >= DUREE_MINIMALE_MECHE, `graine ${graine} : ${duree}`);
        assert.ok(duree <= DUREE_MAXIMALE_MECHE, `graine ${graine} : ${duree}`);
      }
    });
  });

  it('atteint les deux bornes aux extrêmes du hasard', () => {
    assert.equal(
      tirerDureeDeMeche(() => 0),
      DUREE_MINIMALE_MECHE,
    );
    assert.equal(
      tirerDureeDeMeche(() => 0.999_999_999),
      DUREE_MAXIMALE_MECHE,
    );
  });

  it('varie d’une manche à l’autre : des mèches courtes comme des longues', () => {
    const durees: number[] = [];
    pourChaqueGraine((alea) => durees.push(tirerDureeDeMeche(alea)));

    assert.ok(new Set(durees).size > 250, 'les durées se répètent trop');
    assert.ok(durees.some((duree) => duree < 30_000));
    assert.ok(durees.some((duree) => duree > 50_000));
  });

  it('fixe l’heure de l’explosion à partir de l’heure donnée par l’horloge', () => {
    assert.equal(
      heureDExplosion(() => 0, horlogeFigee(ALLUMAGE)),
      ALLUMAGE + 20_000,
    );
    pourChaqueGraine((alea, graine) => {
      const heure = heureDExplosion(alea, horlogeFigee(ALLUMAGE));
      assert.ok(heure >= ALLUMAGE + 20_000 && heure <= ALLUMAGE + 60_000, `graine ${graine}`);
    });
  });

  it('n’a pas explosé avant l’heure, a explosé à l’heure dite et après', () => {
    const heure = ALLUMAGE + 35_000;

    assert.equal(aExplose(heure, horlogeFigee(ALLUMAGE)), false);
    assert.equal(aExplose(heure, horlogeFigee(heure - 1)), false);
    assert.equal(aExplose(heure, horlogeFigee(heure)), true);
    assert.equal(aExplose(heure, horlogeFigee(heure + 3_600_000)), true);
  });
});
