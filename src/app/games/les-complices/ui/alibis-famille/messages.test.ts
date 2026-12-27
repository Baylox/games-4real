import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CodeErreurAlibiFamille } from '../../session/alibis-famille';
import {
  annonceAjout,
  annonceRetrait,
  compteDAlibis,
  libelleRetrait,
  messageErreurAlibiFamille,
  refusVisible,
} from './messages';

describe('messageErreurAlibiFamille', () => {
  it('donne à chaque refus son message', () => {
    const messages: Record<CodeErreurAlibiFamille, string> = {
      ALIBI_VIDE: 'Écris un alibi.',
      ALIBI_TROP_LONG: 'Un alibi tient en 40 caractères au plus. Raccourcis-le.',
      ALIBI_EN_DOUBLE: '\u00ab\u00a0chez mamie Jeanne\u00a0\u00bb est déjà dans ta liste.',
      ALIBI_DU_JEU: '\u00ab\u00a0chez mamie Jeanne\u00a0\u00bb est déjà un alibi du jeu.',
      TROP_D_ALIBIS: 'Tu as 50 alibis, le maximum. Retire un alibi pour en ajouter un autre.',
    };
    for (const [code, message] of Object.entries(messages)) {
      assert.equal(
        messageErreurAlibiFamille(code as CodeErreurAlibiFamille, 'chez mamie Jeanne'),
        message,
        code,
      );
    }
  });

  it('nomme l’alibi du jeu tel que le jeu l’écrit', () => {
    assert.equal(
      messageErreurAlibiFamille('ALIBI_DU_JEU', 'au casino'),
      '\u00ab\u00a0au casino\u00a0\u00bb est déjà un alibi du jeu.',
    );
  });

  it('se passe de l’alibi existant quand il n’est pas connu', () => {
    assert.equal(
      messageErreurAlibiFamille('ALIBI_EN_DOUBLE', null),
      'Cet alibi est déjà dans ta liste.',
    );
    assert.equal(
      messageErreurAlibiFamille('ALIBI_DU_JEU', null),
      'Cet alibi est déjà dans le jeu.',
    );
  });
});

describe('refusVisible', () => {
  it('ne signale un alibi vide qu’après une tentative d’ajout', () => {
    assert.equal(refusVisible('ALIBI_VIDE', false), null);
    assert.equal(refusVisible('ALIBI_VIDE', true), 'ALIBI_VIDE');
  });

  it('signale les autres refus dès la saisie', () => {
    assert.equal(refusVisible('ALIBI_TROP_LONG', false), 'ALIBI_TROP_LONG');
    assert.equal(refusVisible('ALIBI_EN_DOUBLE', false), 'ALIBI_EN_DOUBLE');
    assert.equal(refusVisible('ALIBI_DU_JEU', false), 'ALIBI_DU_JEU');
    assert.equal(refusVisible(null, true), null);
  });
});

describe('textes de l’écran « Alibis de la famille »', () => {
  it('nomme l’alibi dans le libellé du bouton qui le retire', () => {
    assert.equal(libelleRetrait('chez mamie Jeanne'), 'Retirer l’alibi chez mamie Jeanne');
  });

  it('annonce l’ajout d’un alibi en le nommant', () => {
    assert.equal(
      annonceAjout('chez mamie Jeanne'),
      'Alibi \u00ab\u00a0chez mamie Jeanne\u00a0\u00bb ajouté.',
    );
  });

  it('annonce le retrait d’un alibi en le nommant', () => {
    assert.equal(
      annonceRetrait('chez mamie Jeanne'),
      'Alibi \u00ab\u00a0chez mamie Jeanne\u00a0\u00bb retiré.',
    );
  });

  it('compte les alibis, au singulier comme au pluriel', () => {
    assert.equal(compteDAlibis(1), '1 alibi');
    assert.equal(compteDAlibis(2), '2 alibis');
    assert.equal(compteDAlibis(3), '3 alibis');
  });
});
