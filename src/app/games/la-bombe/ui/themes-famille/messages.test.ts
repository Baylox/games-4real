import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CodeErreurThemeFamille } from '../../session/themes-famille';
import {
  annonceAjout,
  annonceRetrait,
  compteDeThemes,
  libelleRetrait,
  messageErreurThemeFamille,
  refusVisible,
} from './messages';

describe('messageErreurThemeFamille', () => {
  it('donne à chaque refus son message', () => {
    const messages: Record<CodeErreurThemeFamille, string> = {
      THEME_VIDE: 'Écris un thème.',
      THEME_TROP_LONG: 'Un thème tient en 60 caractères au plus. Raccourcis-le.',
      THEME_EN_DOUBLE: '\u00ab\u00a0Une manie de tonton Gérard\u00a0\u00bb est déjà dans ta liste.',
      TROP_DE_THEMES: 'Tu as 50 thèmes, le maximum. Retire un thème pour en ajouter un autre.',
    };
    for (const [code, message] of Object.entries(messages)) {
      assert.equal(
        messageErreurThemeFamille(code as CodeErreurThemeFamille, 'Une manie de tonton Gérard'),
        message,
        code,
      );
    }
  });

  it('se passe du thème existant quand il n’est pas connu', () => {
    assert.equal(
      messageErreurThemeFamille('THEME_EN_DOUBLE', null),
      'Ce thème est déjà dans ta liste.',
    );
  });
});

describe('refusVisible', () => {
  it('ne signale un thème vide qu’après une tentative d’ajout', () => {
    assert.equal(refusVisible('THEME_VIDE', false), null);
    assert.equal(refusVisible('THEME_VIDE', true), 'THEME_VIDE');
  });

  it('signale les autres refus dès la saisie', () => {
    assert.equal(refusVisible('THEME_TROP_LONG', false), 'THEME_TROP_LONG');
    assert.equal(refusVisible('THEME_EN_DOUBLE', false), 'THEME_EN_DOUBLE');
    assert.equal(refusVisible(null, true), null);
  });
});

describe('textes de l’écran « Thèmes de la famille »', () => {
  it('nomme le thème dans le libellé du bouton qui le retire', () => {
    assert.equal(libelleRetrait('Tonton Gérard'), 'Retirer le thème Tonton Gérard');
  });

  it('annonce l’ajout d’un thème en le nommant', () => {
    assert.equal(
      annonceAjout('Tonton Gérard'),
      'Thème \u00ab\u00a0Tonton Gérard\u00a0\u00bb ajouté.',
    );
  });

  it('annonce le retrait d’un thème en le nommant', () => {
    assert.equal(
      annonceRetrait('Tonton Gérard'),
      'Thème \u00ab\u00a0Tonton Gérard\u00a0\u00bb retiré.',
    );
  });

  it('compte les thèmes, au singulier comme au pluriel', () => {
    assert.equal(compteDeThemes(1), '1 thème');
    assert.equal(compteDeThemes(3), '3 thèmes');
  });
});
