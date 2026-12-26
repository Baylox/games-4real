import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CodeErreurMotsFamille } from '../../session/mots-famille';
import {
  AVERTISSEMENT_MOTS_FAMILLE,
  compteDePaires,
  annonceAjout,
  annonceRetrait,
  libelleRetrait,
  messageErreurMotsFamille,
  refusVisible,
} from './messages';

const PAIRE = ['Mamie Jeanne', 'Tata Odile'] as const;

describe('messageErreurMotsFamille', () => {
  it('donne à chaque refus son message', () => {
    const messages: Record<CodeErreurMotsFamille, string> = {
      MOT_VIDE: 'Écris un mot.',
      MOT_TROP_LONG: 'Choisis un mot de 30 caractères au plus.',
      TROP_DE_MOTS: 'Trois mots au plus, comme « Galette des rois ».',
      MOTS_IDENTIQUES: 'C’est deux fois le même mot. Écris-en un proche, mais différent.',
      PAIRE_EN_DOUBLE: 'La paire Mamie Jeanne / Tata Odile est déjà dans ta liste.',
      TROP_DE_PAIRES: 'Tu as 100 paires, le maximum. Retire une paire pour en ajouter une autre.',
    };
    for (const [code, message] of Object.entries(messages)) {
      assert.equal(messageErreurMotsFamille(code as CodeErreurMotsFamille, PAIRE), message, code);
    }
  });

  it('se passe de la paire en double quand elle n’est pas connue', () => {
    assert.equal(
      messageErreurMotsFamille('PAIRE_EN_DOUBLE', null),
      'Cette paire est déjà dans ta liste.',
    );
  });
});

describe('refusVisible', () => {
  it('ne signale un mot vide qu’après une tentative d’ajout', () => {
    assert.equal(refusVisible('MOT_VIDE', false), null);
    assert.equal(refusVisible('MOT_VIDE', true), 'MOT_VIDE');
  });

  it('signale les autres refus dès la saisie', () => {
    assert.equal(refusVisible('MOT_TROP_LONG', false), 'MOT_TROP_LONG');
    assert.equal(refusVisible('PAIRE_EN_DOUBLE', false), 'PAIRE_EN_DOUBLE');
    assert.equal(refusVisible(null, true), null);
  });
});

describe('textes de l’écran « Mots de la famille »', () => {
  it('prévient que celui qui écrit les mots les connaît', () => {
    assert.equal(
      AVERTISSEMENT_MOTS_FAMILLE,
      'Celui qui écrit les mots les connaît : confie-les plutôt à quelqu’un qui ne joue pas.',
    );
  });

  it('nomme la paire dans le libellé du bouton qui la retire', () => {
    assert.equal(libelleRetrait(PAIRE), 'Retirer la paire Mamie Jeanne / Tata Odile');
  });

  it('annonce l’ajout d’une paire en la nommant', () => {
    assert.equal(annonceAjout(PAIRE), 'Paire Mamie Jeanne / Tata Odile ajoutée.');
  });

  it('annonce le retrait d’une paire en la nommant', () => {
    assert.equal(annonceRetrait(PAIRE), 'Paire Mamie Jeanne / Tata Odile retirée.');
  });

  it('compte les paires, au singulier comme au pluriel', () => {
    assert.equal(compteDePaires(1), '1 paire');
    assert.equal(compteDePaires(2), '2 paires');
    assert.equal(compteDePaires(100), '100 paires');
  });
});
