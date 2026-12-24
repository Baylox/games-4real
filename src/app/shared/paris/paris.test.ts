import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  bilanDesParis,
  clore,
  estParisDeLaTable,
  ouvrirLesParis,
  parieurSuivant,
  placerUnPari,
  repondreALaPremierePrise,
  type Pari,
  type ParisDeLaTable,
} from './paris';

const TABLE = ['Bruno', 'Léa', 'Tom', 'Emma', 'Paul'];
const DUEL = ['Léa', 'Bruno'];

const LEA_PION_TEMPS: Pari = { vainqueur: 0, prise: 'pion', fin: 'temps' };
const BRUNO_FOU_MAT: Pari = { vainqueur: 1, prise: 'fou', fin: 'mat' };
const LEA_FOU_NULLE: Pari = { vainqueur: 0, prise: 'fou', fin: 'nulle' };

function ouverts(presents: readonly string[] = TABLE): ParisDeLaTable {
  const paris = ouvrirLesParis(presents, DUEL, ['temps', 'mat', 'nulle']);
  assert.ok(paris);
  return paris;
}

/** Tom, Emma et Paul ont parié. */
const faits = (): ParisDeLaTable =>
  [LEA_PION_TEMPS, BRUNO_FOU_MAT, LEA_FOU_NULLE].reduce(placerUnPari, ouverts());

describe('la prise des paris', () => {
  it('fait parier les présents qui ne jouent pas, dans l’ordre de la table', () => {
    assert.deepEqual(ouverts().parieurs, ['Tom', 'Emma', 'Paul']);
    assert.deepEqual(ouvrirLesParis(['bruno ', 'Léa', 'Tom'], DUEL, [])?.parieurs, ['Tom']);
  });

  it('n’a pas lieu quand personne ne regarde', () => {
    assert.equal(ouvrirLesParis(['Bruno', 'Léa'], DUEL, []), null);
  });

  it('passe d’un spectateur au suivant, puis laisse la partie commencer', () => {
    let paris = ouverts();
    assert.equal(parieurSuivant(paris), 'Tom');
    paris = placerUnPari(paris, LEA_PION_TEMPS);
    assert.equal(parieurSuivant(paris), 'Emma');
    assert.equal(parieurSuivant(faits()), null);
    assert.deepEqual(placerUnPari(faits(), LEA_PION_TEMPS), faits());
  });

  it('se clôt avant la fin : seuls ceux qui ont parié comptent', () => {
    const paris = clore(placerUnPari(ouverts(), LEA_PION_TEMPS));
    assert.equal(parieurSuivant(paris), null);
    assert.deepEqual(paris.parieurs, ['Tom']);
  });
});

describe('le bilan des paris', () => {
  it('attend que la table dise quelle pièce a été prise en premier', () => {
    assert.equal(bilanDesParis(faits(), 'Léa', 'mat'), null);
  });

  it('n’existe pas quand personne n’a parié', () => {
    const paris = repondreALaPremierePrise(clore(ouverts()), 'pion');
    assert.equal(bilanDesParis(paris, 'Léa', 'mat'), null);
  });

  it('juge chaque pari et désigne le meilleur flair, en tête', () => {
    const bilan = bilanDesParis(repondreALaPremierePrise(faits(), 'fou'), 'Bruno', 'mat');
    assert.deepEqual(bilan?.meilleurs, ['Emma']);
    assert.deepEqual(
      bilan?.parieurs.map(({ prenom, justes }) => [prenom, justes]),
      [
        ['Emma', 3],
        ['Paul', 1],
        ['Tom', 0],
      ],
    );
    assert.deepEqual(bilan?.parieurs[1].verdicts, [
      { question: 'vainqueur', choix: 'Léa', verdict: 'rate' },
      { question: 'prise', choix: 'fou', verdict: 'juste' },
      { question: 'fin', choix: 'nulle', verdict: 'rate' },
    ]);
  });

  it('permet les ex æquo', () => {
    const bilan = bilanDesParis(repondreALaPremierePrise(faits(), 'pion'), null, 'nulle');
    assert.deepEqual(bilan?.meilleurs, ['Tom', 'Paul']);
  });

  it('nulle : le pari sur le vainqueur est raté pour tous', () => {
    const bilan = bilanDesParis(repondreALaPremierePrise(faits(), 'dame'), null, 'nulle');
    assert.deepEqual(
      bilan?.parieurs.map(({ verdicts }) => verdicts[0].verdict),
      ['rate', 'rate', 'rate'],
    );
    assert.deepEqual(bilan?.meilleurs, ['Paul']);
  });

  it('sans réponse sûre de la table, le pari sur la prise ne compte pour personne', () => {
    const bilan = bilanDesParis(repondreALaPremierePrise(faits(), 'aucune'), 'Bruno', 'temps');
    assert.ok(bilan?.parieurs.every(({ verdicts }) => verdicts[1].verdict === 'annule'));
    assert.deepEqual(bilan?.meilleurs, ['Tom', 'Emma']);
  });

  it('ne désigne personne quand tout est raté', () => {
    const bilan = bilanDesParis(
      repondreALaPremierePrise(
        placerUnPari(ouverts(['Léa', 'Bruno', 'Tom']), LEA_PION_TEMPS),
        'dame',
      ),
      'Bruno',
      'mat',
    );
    assert.deepEqual(bilan?.meilleurs, []);
  });

  it('se corrige : une réponse retirée repose la question', () => {
    const paris = repondreALaPremierePrise(repondreALaPremierePrise(faits(), 'fou'), null);
    assert.equal(bilanDesParis(paris, 'Léa', 'mat'), null);
  });

  it('sans question sur la fin, ne juge que deux paris', () => {
    const paris = ouvrirLesParis(TABLE, DUEL, []);
    assert.ok(paris);
    const un = clore(placerUnPari(paris, { vainqueur: 0, prise: 'pion', fin: null }));
    const bilan = bilanDesParis(repondreALaPremierePrise(un, 'pion'), 'Léa', 'victoire');
    assert.deepEqual(
      bilan?.parieurs[0].verdicts.map(({ question }) => question),
      ['vainqueur', 'prise'],
    );
  });
});

describe('les paris relus du téléphone', () => {
  it('se relisent à chaque étape', () => {
    for (const paris of [ouverts(), faits(), repondreALaPremierePrise(faits(), 'aucune')]) {
      assert.equal(estParisDeLaTable(JSON.parse(JSON.stringify(paris))), true);
    }
  });

  it('sont ignorés s’ils sont abîmés', () => {
    const bons = faits();
    for (const abimes of [
      null,
      'paris',
      { ...bons, version: 2 },
      { ...bons, duellistes: ['Léa'] },
      { ...bons, parieurs: ['Tom'] },
      { ...bons, parieurs: [1, 2, 3] },
      { ...bons, fins: ['pluie'] },
      { ...bons, premierePrise: 'roi' },
      { ...bons, paris: [{ vainqueur: 2, prise: 'pion', fin: 'mat' }] },
      { ...bons, paris: [{ vainqueur: 0, prise: 'roi', fin: 'mat' }] },
      { ...bons, paris: [{ vainqueur: 0, prise: 'pion', fin: null }] },
      { ...bons, fins: [], paris: [LEA_PION_TEMPS] },
    ]) {
      assert.equal(estParisDeLaTable(abimes), false, JSON.stringify(abimes));
    }
  });
});
