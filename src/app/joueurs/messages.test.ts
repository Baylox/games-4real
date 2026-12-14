import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CodeErreurJoueurs } from '../core/joueurs/joueurs';
import { messageErreurJoueurs } from './messages';

const CODES: readonly CodeErreurJoueurs[] = [
  'PRENOM_VIDE',
  'PRENOM_TROP_LONG',
  'PRENOM_EN_DOUBLE',
  'TROP_DE_JOUEURS',
  'POSITION_INVALIDE',
];

describe('messageErreurJoueurs', () => {
  it('donne un message pour chaque erreur', () => {
    for (const code of CODES) {
      assert.ok(messageErreurJoueurs(code, 'Alice').length > 0, code);
    }
  });

  it('nomme le joueur déjà inscrit et dit quoi faire en cas de doublon', () => {
    const message = messageErreurJoueurs('PRENOM_EN_DOUBLE', 'Alice');
    assert.match(message, /Alice/);
    assert.match(message, /initiale/);
  });
});
