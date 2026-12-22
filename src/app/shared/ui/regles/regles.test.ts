import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from './aides-test';
import { ecrireRegles, textesDesRegles } from './regles';

const REGLES = ecrireRegles({
  but: 'Trouve « le bon mot » !',
  etapes: ['Lis ton mot : il est secret.', 'Parle ; puis vote.'],
  details: [
    {
      titre: 'Les rôles',
      lignes: ['Prêt ?', { nom: 'Le dindon', texte: 'Il gagne : il sort.' }],
    },
  ],
});

describe('ecrireRegles', () => {
  it('pose partout les espaces insécables de la typographie française', () => {
    assert.equal(REGLES.but, 'Trouve «\u00a0le bon mot\u00a0»\u00a0!');
    assert.deepEqual(REGLES.etapes, [
      'Lis ton mot\u00a0: il est secret.',
      'Parle\u00a0; puis vote.',
    ]);
    assert.deepEqual(REGLES.details[0].lignes, [
      'Prêt\u00a0?',
      { nom: 'Le dindon', texte: 'Il gagne\u00a0: il sort.' },
    ]);
  });
});

describe('textesDesRegles', () => {
  it('donne tout, dans l’ordre de lecture', () => {
    assert.deepEqual(textesDesRegles(REGLES), [
      'Trouve «\u00a0le bon mot\u00a0»\u00a0!',
      'Lis ton mot\u00a0: il est secret.',
      'Parle\u00a0; puis vote.',
      'Les rôles',
      'Prêt\u00a0?',
      'Le dindon\u00a0: Il gagne\u00a0: il sort.',
    ]);
  });
});

describe('fautesDeLectureFacile', () => {
  it('laisse passer des règles courtes', () => {
    assert.deepEqual(fautesDeLectureFacile(REGLES), []);
  });

  it('signale un but en deux phrases, trop d’étapes, une étape trop chargée et une phrase trop longue', () => {
    const longue = `${Array.from({ length: 21 }, () => 'mot').join(' ')}.`;
    const fautes = fautesDeLectureFacile(
      ecrireRegles({
        but: 'Un. Deux.',
        etapes: [longue, 'Un. Deux. Trois. Quatre. Cinq.', 'a', 'b', 'c', 'd', 'e'],
        details: [],
      }),
    );
    assert.equal(fautes.length, 4);
  });
});
