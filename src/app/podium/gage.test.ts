import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classement } from '../core/scores/scores';
import { derniersDuClassement, libelleDuTirage, tirerUnGage, titreDuGage } from './gage';

const GAGES: readonly string[] = ['Chante', 'Mime', 'Raconte', 'Applaudis'];

/** Générateur déterministe (mulberry32) : une graine rejoue toujours le même tirage. */
function alea(graine: number): () => number {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('derniersDuClassement', () => {
  it('donne le seul dernier du classement', () => {
    const lignes = classement([
      { prenom: 'Alice', points: 4 },
      { prenom: 'Bruno', points: 12 },
      { prenom: 'Emma', points: 1 },
    ]);

    assert.deepEqual(derniersDuClassement(lignes), ['Emma']);
  });

  it('donne tous les ex æquo de la dernière place, dans l’ordre du classement', () => {
    const lignes = classement([
      { prenom: 'Emma', points: 2 },
      { prenom: 'Bruno', points: 12 },
      { prenom: 'Chloé', points: 2 },
      { prenom: 'David', points: 2 },
    ]);

    assert.deepEqual(derniersDuClassement(lignes), ['Chloé', 'David', 'Emma']);
  });

  it('ne désigne personne sans classement', () => {
    assert.deepEqual(derniersDuClassement([]), []);
  });

  it('ne désigne personne quand tout le monde est à égalité', () => {
    const lignes = classement([
      { prenom: 'Alice', points: 5 },
      { prenom: 'Bruno', points: 5 },
      { prenom: 'Chloé', points: 5 },
    ]);

    assert.deepEqual(derniersDuClassement(lignes), []);
  });

  it('ne désigne pas un joueur seul au classement', () => {
    assert.deepEqual(derniersDuClassement(classement([{ prenom: 'Alice', points: 5 }])), []);
  });
});

describe('libelleDuTirage', () => {
  it('nomme le dernier', () => {
    assert.equal(libelleDuTirage(['Emma']), 'Tirer un gage pour Emma');
  });

  it('nomme les derniers ex æquo', () => {
    assert.equal(
      libelleDuTirage(['Chloé', 'Emma']),
      'Tirer un gage pour les derniers\u00a0: Chloé et Emma',
    );
    assert.equal(
      libelleDuTirage(['Chloé', 'David', 'Emma']),
      'Tirer un gage pour les derniers\u00a0: Chloé, David et Emma',
    );
  });
});

describe('titreDuGage', () => {
  it('attribue le gage au dernier, en élidant « de » devant une voyelle', () => {
    assert.equal(titreDuGage(['Bruno']), 'Le gage de Bruno');
    assert.equal(titreDuGage(['Emma']), 'Le gage d’Emma');
  });

  it('attribue le gage aux derniers ex æquo, chacun son tour : les gages sont écrits pour un seul', () => {
    assert.equal(titreDuGage(['Chloé', 'Emma']), 'Le gage de Chloé et Emma, chacun son tour');
    assert.equal(
      titreDuGage(['Emma', 'Hugo', 'Zoé']),
      'Le gage d’Emma, Hugo et Zoé, chacun son tour',
    );
  });
});

describe('tirerUnGage', () => {
  it('tire un gage de la liste', () => {
    for (let graine = 0; graine < 200; graine++) {
      const gage = tirerUnGage(GAGES, [], alea(graine));
      assert.ok(gage !== null && GAGES.includes(gage), String(gage));
    }
  });

  it('suit le hasard injecté, d’un bout à l’autre de la liste', () => {
    assert.equal(
      tirerUnGage(GAGES, [], () => 0),
      'Chante',
    );
    assert.equal(
      tirerUnGage(GAGES, [], () => 0.5),
      'Raconte',
    );
    assert.equal(
      tirerUnGage(GAGES, [], () => 0.999999),
      'Applaudis',
    );
  });

  it('peut tirer chaque gage', () => {
    const tires = new Set<string | null>();
    for (let graine = 0; graine < 200; graine++) {
      tires.add(tirerUnGage(GAGES, [], alea(graine)));
    }

    assert.deepEqual([...tires].sort(), [...GAGES].sort());
  });

  it('ne retire jamais un gage déjà sorti', () => {
    for (let graine = 0; graine < 200; graine++) {
      const hasard = alea(graine);
      const sortis: string[] = [];
      for (let tirage = 0; tirage < GAGES.length; tirage++) {
        const gage = tirerUnGage(GAGES, sortis, hasard);
        assert.ok(gage !== null && !sortis.includes(gage), `graine ${graine} : ${String(gage)}`);
        sortis.push(gage);
      }
      assert.deepEqual([...sortis].sort(), [...GAGES].sort());
    }
  });

  it('ne tire plus rien quand tous les gages sont sortis', () => {
    assert.equal(
      tirerUnGage(GAGES, [...GAGES], () => 0),
      null,
    );
    assert.equal(
      tirerUnGage([], [], () => 0),
      null,
    );
  });

  it('ne modifie ni la liste ni les gages déjà sortis', () => {
    const liste = Object.freeze([...GAGES]);
    const sortis = Object.freeze(['Mime']);

    assert.equal(
      tirerUnGage(liste, sortis, () => 0),
      'Chante',
    );
  });
});
