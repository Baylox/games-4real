import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ALIBIS, QUESTIONS } from '../session/donnees';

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

  it('se lisent d’un coup d’œil : quelques mots courts', () => {
    for (const lieu of ALIBIS) {
      const mots = lieu.split(/[ ’]/);
      assert.ok(mots.length <= 6, lieu);
      assert.ok(lieu.length <= 30, lieu);
      assert.ok(Math.max(...mots.map((mot) => mot.length)) <= 12, lieu);
    }
  });
});

describe('les questions', () => {
  it('sont au moins vingt-quatre, toutes différentes', () => {
    assert.ok(QUESTIONS.length >= 24);
    assert.equal(new Set(QUESTIONS).size, QUESTIONS.length);
  });

  it('sont courtes, et bien ponctuées', () => {
    for (const question of QUESTIONS) {
      assert.match(question, /^\p{Lu}.*\u00a0\?$/u, question);
      assert.doesNotMatch(question, /'/, question);
      assert.ok(question.split(/\s/).length <= 9, question);
    }
  });
});
