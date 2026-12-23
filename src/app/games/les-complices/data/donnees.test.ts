import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ALIBIS, QUESTIONS, RELANCES } from '../session/donnees';

const DEBUTS =
  /^(au |aux |à la |à l’|à un |à une |dans un |dans une |dans la |dans le |dans les |sur un |sur une |chez un |chez une |chez le |chez les |en )\p{Ll}/u;

describe('les alibis', () => {
  it('sont au moins soixante, tous différents', () => {
    assert.ok(ALIBIS.length >= 60, String(ALIBIS.length));
    assert.equal(new Set(ALIBIS.map((lieu) => lieu.toLocaleLowerCase('fr'))).size, ALIBIS.length);
  });

  it('se lisent après « Tu étais », sans point', () => {
    for (const lieu of ALIBIS) {
      assert.match(lieu, DEBUTS, lieu);
      assert.doesNotMatch(lieu, /[.'?!]/, lieu);
    }
  });

  it('ne mettent personne mal à l’aise', () => {
    for (const lieu of ALIBIS) {
      assert.doesNotMatch(
        lieu,
        /enterrement|cimetière|hôpital|prison|tribunal|commissariat|bunker|dentiste|sauna|motel/u,
      );
    }
  });

  it('se lisent d’un coup d’œil : quelques mots courts', () => {
    for (const lieu of ALIBIS) {
      const mots = lieu.split(/[ ’]/);
      assert.ok(mots.length <= 6, lieu);
      assert.ok(lieu.length <= 30, lieu);
      assert.ok(Math.max(...mots.map((mot) => mot.length)) <= 12, lieu);
    }
  });
});

describe('les consignes', () => {
  const TOUTES = [...QUESTIONS, ...RELANCES];

  it('des deux premiers mots sont au moins vingt ; celles du troisième, une dizaine, à part', () => {
    assert.ok(QUESTIONS.length >= 20, String(QUESTIONS.length));
    assert.ok(RELANCES.length >= 10, String(RELANCES.length));
    assert.equal(new Set(TOUTES).size, TOUTES.length);
  });

  it('demandent une chose, en quelques mots, sans poser de question', () => {
    for (const consigne of TOUTES) {
      assert.match(consigne, /^(Un|Une|Quelqu’un|Quelque chose) \p{Ll}[^.?!']*$/u, consigne);
      assert.ok(consigne.split(/\s/).length <= 6, consigne);
    }
  });

  it('ne demandent rien d’intime, ni rien qui trahit le lieu d’un coup', () => {
    for (const consigne of TOUTES) {
      assert.doesNotMatch(consigne, /honte|peur|secret|amour|corps|argent|regret/iu, consigne);
      assert.doesNotMatch(consigne, /interdit/iu, consigne);
    }
  });

  it('gardent le moyen d’y aller pour les deux premiers mots', () => {
    assert.ok(QUESTIONS.includes('Un moyen d’y aller'));
    assert.equal(RELANCES.includes('Un moyen d’y aller'), false);
  });
});
