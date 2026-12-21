import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CodeErreurJoueurs } from '../core/joueurs/joueurs';
import { erreurVisible, messageErreurJoueurs, messageQuiCommence } from './messages';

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

describe('erreurVisible', () => {
  it('ne signale un prénom vide qu’après une tentative d’ajout', () => {
    assert.equal(erreurVisible('PRENOM_VIDE', false), null);
    assert.equal(erreurVisible('PRENOM_VIDE', true), 'PRENOM_VIDE');
  });

  it('signale les autres erreurs dès la saisie', () => {
    assert.equal(erreurVisible('PRENOM_EN_DOUBLE', false), 'PRENOM_EN_DOUBLE');
    assert.equal(erreurVisible('PRENOM_TROP_LONG', false), 'PRENOM_TROP_LONG');
    assert.equal(erreurVisible(null, true), null);
  });
});

describe('messageQuiCommence', () => {
  it('annonce qui commence, avec une espace insécable avant le point d’exclamation', () => {
    assert.equal(messageQuiCommence('Chloé'), 'C’est Chloé qui commence\u00a0!');
    assert.equal(messageQuiCommence('Chloé', 1), 'C’est Chloé qui commence\u00a0!');
  });

  it('signale que le même joueur ressort, avec le nombre de tirages de suite', () => {
    assert.equal(
      messageQuiCommence('Chloé', 2),
      'Encore Chloé, 2\u00a0fois de suite\u00a0! C’est toujours Chloé qui commence.',
    );
    assert.equal(
      messageQuiCommence('Chloé', 3),
      'Encore Chloé, 3\u00a0fois de suite\u00a0! C’est toujours Chloé qui commence.',
    );
  });
});
