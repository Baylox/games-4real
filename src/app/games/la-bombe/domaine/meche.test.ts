import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { horlogeFigee, pourChaqueGraine } from './aides-test';
import {
  aExplose,
  DUREES_DE_MECHE,
  estMeche,
  heureDExplosion,
  MECHE_PAR_DEFAUT,
  MECHES_POSSIBLES,
  tirerDureeDeMeche,
} from './meche';

const NORMALE = DUREES_DE_MECHE.normale;

describe('mèche de la bombe', () => {
  const ALLUMAGE = 1_700_000_000_000;

  it('brûle entre 20 et 60 secondes', () => {
    assert.deepEqual(NORMALE, { minimum: 20_000, maximum: 60_000 });
  });

  it('propose une mèche normale, par défaut, et une courte de 10 à 30 secondes', () => {
    assert.deepEqual([...MECHES_POSSIBLES], ['normale', 'courte']);
    assert.equal(MECHE_PAR_DEFAUT, 'normale');
    assert.deepEqual(DUREES_DE_MECHE.courte, { minimum: 10_000, maximum: 30_000 });
  });

  it('reconnaît ses mèches et refuse le reste', () => {
    for (const meche of MECHES_POSSIBLES) {
      assert.equal(estMeche(meche), true, meche);
    }
    for (const autre of ['longue', 'Courte', '', 0, null, undefined, {}]) {
      assert.equal(estMeche(autre), false, String(autre));
    }
  });

  it('tire la mèche courte entre 10 et 30 secondes, quelle que soit la graine', () => {
    const durees: number[] = [];
    pourChaqueGraine((alea, graine) => {
      for (let tirage = 0; tirage < 20; tirage++) {
        const duree = tirerDureeDeMeche(alea, 'courte');
        assert.ok(Number.isInteger(duree), `graine ${graine} : ${duree}`);
        assert.ok(duree >= 10_000 && duree <= 30_000, `graine ${graine} : ${duree}`);
        durees.push(duree);
      }
    });
    assert.ok(durees.some((duree) => duree < 15_000));
    assert.ok(durees.some((duree) => duree > 25_000));
    assert.equal(
      tirerDureeDeMeche(() => 0, 'courte'),
      10_000,
    );
    assert.equal(
      tirerDureeDeMeche(() => 0.999_999_999, 'courte'),
      30_000,
    );
  });

  it('tire la mèche normale entre 20 et 60 secondes quand on la demande', () => {
    pourChaqueGraine((alea, graine) => {
      const duree = tirerDureeDeMeche(alea, 'normale');
      assert.ok(duree >= 20_000 && duree <= 60_000, `graine ${graine} : ${duree}`);
    });
  });

  it('tire une durée entière entre les deux bornes, quelle que soit la graine', () => {
    pourChaqueGraine((alea, graine) => {
      for (let tirage = 0; tirage < 20; tirage++) {
        const duree = tirerDureeDeMeche(alea);
        assert.ok(Number.isInteger(duree), `graine ${graine} : ${duree}`);
        assert.ok(duree >= NORMALE.minimum, `graine ${graine} : ${duree}`);
        assert.ok(duree <= NORMALE.maximum, `graine ${graine} : ${duree}`);
      }
    });
  });

  it('atteint les deux bornes aux extrêmes du hasard', () => {
    assert.equal(
      tirerDureeDeMeche(() => 0),
      NORMALE.minimum,
    );
    assert.equal(
      tirerDureeDeMeche(() => 0.999_999_999),
      NORMALE.maximum,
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

  it('fixe l’heure de l’explosion dans les bornes de la mèche courte', () => {
    pourChaqueGraine((alea, graine) => {
      const heure = heureDExplosion(alea, horlogeFigee(ALLUMAGE), 'courte');
      assert.ok(heure >= ALLUMAGE + 10_000 && heure <= ALLUMAGE + 30_000, `graine ${graine}`);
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
