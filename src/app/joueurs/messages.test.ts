import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CodeErreurJoueurs } from '../core/joueurs/joueurs';
import {
  annonceAjoutJoueur,
  annoncePlaceJoueur,
  annonceRetraitJoueur,
  erreurVisible,
  messageErreurJoueurs,
  messageQuiCommence,
} from './messages';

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
    assert.equal(messageQuiCommence('Chloé'), 'C’est Chloé qui commence.');
    assert.equal(messageQuiCommence('Chloé', 1), 'C’est Chloé qui commence.');
  });

  it('signale que le même joueur ressort, avec le nombre de tirages de suite', () => {
    assert.equal(
      messageQuiCommence('Chloé', 2),
      'Encore Chloé, 2\u00a0fois de suite. C’est toujours Chloé qui commence.',
    );
    assert.equal(
      messageQuiCommence('Chloé', 3),
      'Encore Chloé, 3\u00a0fois de suite. C’est toujours Chloé qui commence.',
    );
  });
});

describe('annonces aux lecteurs d’écran', () => {
  it('nomme le joueur ajouté, sans accord qu’on ne peut pas connaître', () => {
    assert.equal(annonceAjoutJoueur('Léa'), 'Léa rejoint la partie.');
  });

  it('nomme le joueur retiré', () => {
    assert.equal(annonceRetraitJoueur('Bruno'), 'Bruno ne joue plus.');
  });

  it('donne la nouvelle place du joueur déplacé et le nombre de joueurs', () => {
    assert.equal(
      annoncePlaceJoueur('Léa', 2, 5),
      'Léa est maintenant à la place 2\u00a0sur\u00a05.',
    );
  });

  it('change d’annonce à chaque déplacement du même joueur', () => {
    assert.notEqual(annoncePlaceJoueur('Léa', 1, 3), annoncePlaceJoueur('Léa', 2, 3));
  });
});
