import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estTerminee, gagnants, mancheLaPlusLongue, manchesReussies, verdicts } from './verdict';
import type { MancheJouee } from './types';

/** La manche racontée dans les règles : Alice 0, Bruno 1, Chloé 2, David 3. */
const MANCHE: MancheJouee = {
  premier: 0,
  contrats: ['double', 'genereux', 'discret', 'dernier'],
  plis: [0, 0, 3, 2, 1, 3],
  accusations: [
    { cible: 3, contrat: 'dernier' },
    { cible: 0, contrat: 'paire' },
    { cible: 3, contrat: 'gourmand' },
    { cible: 0, contrat: 'gourmand' },
  ],
};

describe('le verdict d’une manche', () => {
  it('réussi, raté, réussi, découvert : la manche racontée dans les règles', () => {
    assert.deepEqual(verdicts(MANCHE), ['reussi', 'rate', 'reussi', 'decouvert']);
  });

  it('un contrat raté reste raté, même deviné', () => {
    const accusations = [...MANCHE.accusations];
    accusations[0] = { cible: 1, contrat: 'genereux' };
    assert.deepEqual(verdicts({ ...MANCHE, accusations }), ['reussi', 'rate', 'reussi', 'reussi']);
  });

  it('on ne se découvre pas soi-même, et une seule bonne accusation suffit', () => {
    const accusations = MANCHE.accusations.map(() => ({ cible: 2, contrat: 'discret' as const }));
    accusations[2] = { cible: 0, contrat: 'discret' };
    assert.equal(verdicts({ ...MANCHE, accusations })[2], 'decouvert');
  });
});

describe('la fin de la partie', () => {
  it('compte les manches réussies de chacun', () => {
    assert.deepEqual(manchesReussies([], 4), [0, 0, 0, 0]);
    assert.deepEqual(manchesReussies([MANCHE, MANCHE], 4), [2, 0, 2, 0]);
  });

  it('s’arrête quand un joueur est seul en tête avec assez de manches', () => {
    assert.equal(estTerminee([1, 1, 0], 2, 2), false);
    assert.equal(estTerminee([2, 1, 0], 3, 2), true);
    assert.equal(estTerminee([2, 1, 0], 3, 3), false);
    assert.equal(estTerminee([3, 2, 2], 5, 3), true);
  });

  it('continue quand la tête est partagée, jusqu’à la dernière manche possible', () => {
    assert.equal(estTerminee([2, 2, 0], 3, 2), false);
    assert.deepEqual([mancheLaPlusLongue(2), mancheLaPlusLongue(3)], [6, 9]);
    assert.equal(estTerminee([2, 2, 0], 6, 2), true);
    assert.equal(estTerminee([1, 0, 0], 6, 2), true);
  });

  it('désigne le ou les joueurs en tête, et personne si rien n’a réussi', () => {
    assert.deepEqual(gagnants([2, 1, 0]), [0]);
    assert.deepEqual(gagnants([2, 1, 2]), [0, 2]);
    assert.deepEqual(gagnants([0, 0, 0]), []);
  });
});
