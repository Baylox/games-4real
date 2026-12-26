import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  bilanDesParis,
  clore,
  estParisDeLaTable,
  ouvrirLesParis,
  parieurSuivant,
  placerUnPari,
  repondreSurLaDame,
  type Pari,
  type ParisDeLaTable,
} from './paris';

const TABLE = ['Bruno', 'Léa', 'Tom', 'Emma', 'Paul'];
const DUEL = ['Léa', 'Bruno'];

const LEA_LEA_TEMPS: Pari = { vainqueur: 0, dame: 0, fin: 'temps' };
const BRUNO_BRUNO_MAT: Pari = { vainqueur: 1, dame: 1, fin: 'mat' };
const LEA_BRUNO_NULLE: Pari = { vainqueur: 0, dame: 1, fin: 'nulle' };

function ouverts(presents: readonly string[] = TABLE): ParisDeLaTable {
  const paris = ouvrirLesParis(presents, DUEL, ['temps', 'mat', 'nulle']);
  assert.ok(paris);
  return paris;
}

/** Tom, Emma et Paul ont parié. */
const faits = (): ParisDeLaTable =>
  [LEA_LEA_TEMPS, BRUNO_BRUNO_MAT, LEA_BRUNO_NULLE].reduce(placerUnPari, ouverts());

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
    paris = placerUnPari(paris, LEA_LEA_TEMPS);
    assert.equal(parieurSuivant(paris), 'Emma');
    assert.equal(parieurSuivant(faits()), null);
    assert.deepEqual(placerUnPari(faits(), LEA_LEA_TEMPS), faits());
  });

  it('se clôt avant la fin : seuls ceux qui ont parié comptent', () => {
    const paris = clore(placerUnPari(ouverts(), LEA_LEA_TEMPS));
    assert.equal(parieurSuivant(paris), null);
    assert.deepEqual(paris.parieurs, ['Tom']);
  });
});

describe('le bilan des paris', () => {
  it('attend que la table dise qui a perdu sa dame en premier', () => {
    assert.equal(bilanDesParis(faits(), 'Léa', 'mat'), null);
  });

  it('n’existe pas quand personne n’a parié', () => {
    const paris = repondreSurLaDame(clore(ouverts()), 0);
    assert.equal(bilanDesParis(paris, 'Léa', 'mat'), null);
  });

  it('juge chaque pari et désigne le meilleur flair, en tête', () => {
    const bilan = bilanDesParis(repondreSurLaDame(faits(), 1), 'Bruno', 'mat');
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
      { question: 'dame', choix: 'Bruno', verdict: 'juste' },
      { question: 'fin', choix: 'nulle', verdict: 'rate' },
    ]);
  });

  it('permet les ex æquo', () => {
    const bilan = bilanDesParis(repondreSurLaDame(faits(), 0), null, 'nulle');
    assert.deepEqual(bilan?.meilleurs, ['Tom', 'Paul']);
  });

  it('nulle : le pari sur le vainqueur est raté pour tous', () => {
    const bilan = bilanDesParis(repondreSurLaDame(faits(), 'personne'), null, 'nulle');
    assert.deepEqual(
      bilan?.parieurs.map(({ verdicts }) => verdicts[0].verdict),
      ['rate', 'rate', 'rate'],
    );
    assert.deepEqual(bilan?.meilleurs, ['Paul']);
  });

  it('sans réponse sûre de la table, le pari sur la dame ne compte pour personne', () => {
    const bilan = bilanDesParis(repondreSurLaDame(faits(), 'inconnue'), 'Bruno', 'temps');
    assert.ok(bilan?.parieurs.every(({ verdicts }) => verdicts[1].verdict === 'annule'));
    assert.deepEqual(bilan?.meilleurs, ['Tom', 'Emma']);
    const justes = Object.fromEntries(bilan?.parieurs.map((p) => [p.prenom, p.justes]) ?? []);
    assert.deepEqual(justes, { Tom: 1, Emma: 1, Paul: 0 });
  });

  it('« Personne » se parie et se vérifie comme le reste', () => {
    const table = placerUnPari(ouverts(), { vainqueur: 1, dame: 'personne', fin: 'mat' });
    const bilan = bilanDesParis(repondreSurLaDame(clore(table), 'personne'), 'Léa', 'temps');
    assert.deepEqual(bilan?.parieurs[0].verdicts[1], {
      question: 'dame',
      choix: 'personne',
      verdict: 'juste',
    });
  });

  it('ne désigne personne quand tout est raté', () => {
    const bilan = bilanDesParis(
      repondreSurLaDame(placerUnPari(ouverts(['Léa', 'Bruno', 'Tom']), LEA_LEA_TEMPS), 'personne'),
      'Bruno',
      'mat',
    );
    assert.deepEqual(bilan?.meilleurs, []);
  });

  it('se corrige : une réponse retirée repose la question', () => {
    const paris = repondreSurLaDame(repondreSurLaDame(faits(), 1), null);
    assert.equal(bilanDesParis(paris, 'Léa', 'mat'), null);
  });

  it('sans question sur la fin, ne juge que deux paris', () => {
    const paris = ouvrirLesParis(TABLE, DUEL, []);
    assert.ok(paris);
    const un = clore(placerUnPari(paris, { vainqueur: 0, dame: 0, fin: null }));
    const bilan = bilanDesParis(repondreSurLaDame(un, 0), 'Léa', 'victoire');
    assert.deepEqual(
      bilan?.parieurs[0].verdicts.map(({ question }) => question),
      ['vainqueur', 'dame'],
    );
  });
});

describe('les paris relus du téléphone', () => {
  it('se relisent à chaque étape', () => {
    for (const paris of [ouverts(), faits(), repondreSurLaDame(faits(), 'inconnue')]) {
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
      { ...bons, premiereDame: 'roi' },
      { ...bons, paris: [{ vainqueur: 2, dame: 0, fin: 'mat' }] },
      { ...bons, paris: [{ vainqueur: 0, dame: 2, fin: 'mat' }] },
      { ...bons, paris: [{ vainqueur: 0, dame: 0, fin: null }] },
      { ...bons, fins: [], paris: [LEA_LEA_TEMPS] },
    ]) {
      assert.equal(estParisDeLaTable(abimes), false, JSON.stringify(abimes));
    }
  });
});
