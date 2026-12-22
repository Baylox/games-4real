import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../stockage/stockage';
import {
  attributsDeConfort,
  CLE_FORT_CONTRASTE,
  CLE_GRAND_TEXTE,
  CLE_LECTURE_FACILE,
  enregistrerChoixFortContraste,
  enregistrerGrandTexte,
  enregistrerLectureFacile,
  fortContrasteEffectif,
  lireChoixFortContraste,
  lireGrandTexte,
  lireLectureFacile,
  resumeDuConfort,
} from './confort-lecture';

const VALEURS_ABIMEES = ['oui', 1, 0, null, { actif: true }, []];

describe('grand texte', () => {
  it('est éteint tant que rien n’est enregistré', () => {
    assert.equal(lireGrandTexte(creerStockageEnMemoire()), false);
  });

  it('relit le réglage enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerGrandTexte(stockage, true);
    assert.equal(lireGrandTexte(stockage), true);
    enregistrerGrandTexte(stockage, false);
    assert.equal(lireGrandTexte(stockage), false);
  });

  it('ignore une valeur inconnue ou abîmée dans le stockage', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of VALEURS_ABIMEES) {
      stockage.ecrire(CLE_GRAND_TEXTE, valeur);
      assert.equal(lireGrandTexte(stockage), false, JSON.stringify(valeur));
    }
  });
});

describe('lecture facile', () => {
  it('est éteint tant que rien n’est enregistré', () => {
    assert.equal(lireLectureFacile(creerStockageEnMemoire()), false);
  });

  it('relit le réglage enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerLectureFacile(stockage, true);
    assert.equal(lireLectureFacile(stockage), true);
    enregistrerLectureFacile(stockage, false);
    assert.equal(lireLectureFacile(stockage), false);
  });

  it('ignore une valeur inconnue ou abîmée dans le stockage', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of VALEURS_ABIMEES) {
      stockage.ecrire(CLE_LECTURE_FACILE, valeur);
      assert.equal(lireLectureFacile(stockage), false, JSON.stringify(valeur));
    }
  });
});

describe('choix du fort contraste', () => {
  it('est absent tant que le joueur n’a rien choisi', () => {
    assert.equal(lireChoixFortContraste(creerStockageEnMemoire()), null);
  });

  it('relit le choix enregistré, dans les deux sens', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerChoixFortContraste(stockage, true);
    assert.equal(lireChoixFortContraste(stockage), true);
    enregistrerChoixFortContraste(stockage, false);
    assert.equal(lireChoixFortContraste(stockage), false);
  });

  it('prend une valeur inconnue ou abîmée pour une absence de choix', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of VALEURS_ABIMEES) {
      stockage.ecrire(CLE_FORT_CONTRASTE, valeur);
      assert.equal(lireChoixFortContraste(stockage), null, JSON.stringify(valeur));
    }
  });
});

describe('fortContrasteEffectif', () => {
  it('suit la préférence du système tant que le joueur n’a rien choisi', () => {
    assert.equal(fortContrasteEffectif(null, true), true);
    assert.equal(fortContrasteEffectif(null, false), false);
  });

  it('laisse le choix du joueur l’emporter dans les deux sens', () => {
    assert.equal(fortContrasteEffectif(true, false), true);
    assert.equal(fortContrasteEffectif(false, true), false);
    assert.equal(fortContrasteEffectif(true, true), true);
    assert.equal(fortContrasteEffectif(false, false), false);
  });
});

const ETEINT = { grandTexte: false, fortContraste: false, lectureFacile: false };
const SANS_ATTRIBUT = {
  'data-grand-texte': null,
  'data-contraste': null,
  'data-lecture-facile': null,
};

describe('attributsDeConfort', () => {
  it('ne pose aucun attribut sur la page avec les réglages habituels', () => {
    assert.deepEqual(attributsDeConfort(ETEINT), SANS_ATTRIBUT);
  });

  it('pose un attribut par réglage actif, chacun de son côté', () => {
    assert.deepEqual(attributsDeConfort({ ...ETEINT, grandTexte: true }), {
      ...SANS_ATTRIBUT,
      'data-grand-texte': 'oui',
    });
    assert.deepEqual(attributsDeConfort({ ...ETEINT, fortContraste: true }), {
      ...SANS_ATTRIBUT,
      'data-contraste': 'fort',
    });
    assert.deepEqual(attributsDeConfort({ ...ETEINT, lectureFacile: true }), {
      ...SANS_ATTRIBUT,
      'data-lecture-facile': 'oui',
    });
  });
});

describe('resumeDuConfort', () => {
  it('résume les réglages actifs en quelques mots', () => {
    assert.equal(resumeDuConfort(ETEINT), 'Affichage habituel');
    assert.equal(resumeDuConfort({ ...ETEINT, grandTexte: true }), 'Grand texte');
    assert.equal(resumeDuConfort({ ...ETEINT, fortContraste: true }), 'Fort contraste');
    assert.equal(resumeDuConfort({ ...ETEINT, lectureFacile: true }), 'Lecture facile');
    assert.equal(
      resumeDuConfort({ ...ETEINT, grandTexte: true, fortContraste: true }),
      'Grand texte et fort contraste',
    );
    assert.equal(
      resumeDuConfort({ grandTexte: true, fortContraste: true, lectureFacile: true }),
      'Grand texte, fort contraste et lecture facile',
    );
  });
});
