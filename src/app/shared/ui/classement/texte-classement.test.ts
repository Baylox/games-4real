import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classement } from '../../../core/scores/scores';
import { texteDuClassement } from './texte-classement';

describe('texteDuClassement', () => {
  it('donne un titre, puis une ligne par joueur avec son rang, son prénom et ses points', () => {
    const texte = texteDuClassement([
      { rang: 1, prenom: 'Alice', points: 6 },
      { rang: 2, prenom: 'Bruno', points: 2 },
    ]);
    assert.equal(
      texte,
      ['Le classement de la soirée', '1. Alice\u00a0: 6 points', '2. Bruno\u00a0: 2 points'].join(
        '\n',
      ),
    );
  });

  it('accorde « point » au singulier pour zéro ou un point', () => {
    const lignes = texteDuClassement([
      { rang: 1, prenom: 'Alice', points: 1 },
      { rang: 2, prenom: 'Bruno', points: 0 },
    ]).split('\n');
    assert.deepEqual(lignes.slice(1), ['1. Alice\u00a0: 1 point', '2. Bruno\u00a0: 0 point']);
  });

  it('garde les ex æquo au même rang, le suivant reprenant sa vraie place', () => {
    const lignes = texteDuClassement(
      classement([
        { prenom: 'David', points: 1 },
        { prenom: 'Chloé', points: 4 },
        { prenom: 'Alice', points: 4 },
        { prenom: 'Bruno', points: 7 },
      ]),
    ).split('\n');
    assert.deepEqual(lignes.slice(1), [
      '1. Bruno\u00a0: 7 points',
      '2. Alice\u00a0: 4 points',
      '2. Chloé\u00a0: 4 points',
      '4. David\u00a0: 1 point',
    ]);
  });

  it('ne contient que du texte, sans adresse ni lien', () => {
    const texte = texteDuClassement([{ rang: 1, prenom: 'Alice', points: 6 }]);
    assert.doesNotMatch(texte, /https?:|www\./);
  });
});
