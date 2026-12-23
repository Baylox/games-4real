import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { empanDuPrenom, lettresDuPrenom } from './empan';

describe('empanDuPrenom', () => {
  it('ne compte que le plus long morceau insécable : on peut couper à l’espace ou après le trait d’union', () => {
    assert.equal(empanDuPrenom('Marie-Christine'), empanDuPrenom('Christine'));
    assert.equal(empanDuPrenom('Jean Christophe'), empanDuPrenom('Christophe'));
    assert.ok(empanDuPrenom('Anne-Lise') > empanDuPrenom('Anne'));
  });

  it('grandit avec le nombre de lettres', () => {
    assert.ok(empanDuPrenom('Maximilien') > empanDuPrenom('Maxime'));
  });

  it('compte plus large les capitales et les lettres larges, plus étroit les lettres fines', () => {
    assert.ok(empanDuPrenom('MAXIMILIEN') > empanDuPrenom('Maximilien'));
    assert.ok(empanDuPrenom('mamma') > empanDuPrenom('nanna'));
    assert.ok(empanDuPrenom('lilli') < empanDuPrenom('nanna'));
  });

  it('ne sous-estime la largeur d’aucune lettre, mesurée dans la police du site', () => {
    for (const [lettre, largeur] of Object.entries(LARGEURS_MESUREES)) {
      // Derrière un « n », pour que le trait d’union reste attaché à son morceau.
      const empan = empanDuPrenom(`n${lettre}`) - empanDuPrenom('n');
      assert.ok(empan >= largeur - 1e-9, `« ${lettre} » : ${empan} < ${largeur}`);
    }
  });

  it('reste proche de la largeur réelle des prénoms longs, sans jamais passer dessous', () => {
    for (const [prenom, largeur] of Object.entries(PRENOMS_MESURES)) {
      const empan = empanDuPrenom(prenom);
      assert.ok(empan >= largeur, `${prenom} : ${empan} < ${largeur}`);
      assert.ok(empan <= largeur * 1.2, `${prenom} : ${empan} bien au-delà de ${largeur}`);
    }
  });

  it('ne descend jamais sous une lettre, même pour un prénom vide', () => {
    assert.ok(empanDuPrenom('') > 0);
    assert.ok(empanDuPrenom('   ') > 0);
  });
});

describe('lettresDuPrenom', () => {
  it('compte les caractères du plus long morceau insécable, trait d’union compris', () => {
    assert.equal(lettresDuPrenom('Maximilien'), 10);
    assert.equal(lettresDuPrenom('Marie-Christine'), 9);
    assert.equal(lettresDuPrenom('Jean Christophe'), 10);
    assert.equal(lettresDuPrenom('Jean-Baptiste'), 8);
    assert.equal(lettresDuPrenom('Anne-Lise'), 5);
  });

  it('compte une lettre accentuée ou une ligature comme un seul caractère', () => {
    assert.equal(lettresDuPrenom('Chloé'), 5);
    assert.equal(lettresDuPrenom('Lætitia'), 7);
  });

  it('ne descend jamais sous une lettre, même pour un prénom vide', () => {
    assert.equal(lettresDuPrenom(''), 1);
    assert.equal(lettresDuPrenom('   '), 1);
  });

  it('avec l’espace entre les lettres, couvre toujours le morceau le plus large', () => {
    // « Lecture facile » ajoute 0,06 em après chaque caractère (styles/_confort.scss).
    const espacement = 0.06;
    for (const prenom of ['Marie-Christine', 'Jean-Baptiste', 'Anne-Lise', 'Lili-Rose']) {
      const morceaux = prenom.split(/(?<=-)/);
      const plusLarge = Math.max(
        ...morceaux.map(
          (morceau) => empanDuPrenom(morceau) + Array.from(morceau).length * espacement,
        ),
      );
      const estimation = empanDuPrenom(prenom) + lettresDuPrenom(prenom) * espacement;
      assert.ok(estimation >= plusLarge - 1e-9, `${prenom} : ${estimation} < ${plusLarge}`);
    }
  });
});

// Largeurs en em, mesurées dans Chrome en Figtree de graisse 650 (celle des prénoms du podium).
const LARGEURS_MESUREES: Readonly<Record<string, number>> = {
  a: 0.53,
  b: 0.59,
  c: 0.55,
  d: 0.59,
  e: 0.55,
  f: 0.39,
  g: 0.6,
  h: 0.57,
  i: 0.26,
  j: 0.29,
  k: 0.53,
  l: 0.24,
  m: 0.87,
  n: 0.57,
  o: 0.58,
  p: 0.6,
  q: 0.59,
  r: 0.37,
  s: 0.47,
  t: 0.4,
  u: 0.57,
  v: 0.55,
  w: 0.83,
  x: 0.52,
  y: 0.57,
  z: 0.48,
  é: 0.55,
  è: 0.55,
  ë: 0.55,
  à: 0.53,
  ç: 0.55,
  î: 0.26,
  ï: 0.26,
  ô: 0.58,
  ù: 0.57,
  ü: 0.57,
  œ: 1,
  æ: 0.88,
  A: 0.71,
  B: 0.61,
  C: 0.72,
  D: 0.7,
  E: 0.59,
  F: 0.55,
  G: 0.75,
  H: 0.75,
  I: 0.29,
  J: 0.55,
  K: 0.66,
  L: 0.53,
  M: 0.86,
  N: 0.77,
  O: 0.79,
  P: 0.6,
  Q: 0.79,
  R: 0.64,
  S: 0.61,
  T: 0.58,
  U: 0.7,
  V: 0.72,
  W: 0.98,
  X: 0.67,
  Y: 0.64,
  Z: 0.63,
  É: 0.59,
  '-': 0.41,
  '’': 0.21,
  "'": 0.24,
  '.': 0.24,
};

const PRENOMS_MESURES: Readonly<Record<string, number>> = {
  Maximilien: 4.9,
  Christine: 4.16,
  Christophe: 5.07,
  Emmanuelle: 5.57,
  Guillaume: 4.56,
  Wilhelmine: 5.08,
  Alexandrine: 5.43,
  Antoinette: 4.96,
  Baptiste: 3.8,
  MAXIMILIEN: 5.83,
  CHRISTOPHE: 6.31,
};
