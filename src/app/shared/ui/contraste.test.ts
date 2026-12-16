import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { couleursDuBloc, rapportDeContraste } from './contraste';

describe('rapportDeContraste', () => {
  it('vaut 21 entre le noir et le blanc, dans les deux sens', () => {
    assert.equal(rapportDeContraste('#000000', '#ffffff'), 21);
    assert.equal(rapportDeContraste('#ffffff', '#000000'), 21);
  });

  it('vaut 1 entre deux couleurs identiques', () => {
    assert.equal(rapportDeContraste('#e2b04a', '#e2b04a'), 1);
  });

  it('suit la formule du WCAG sur un couple connu', () => {
    // Gris #767676 sur blanc : le couple de référence, juste au-dessus de 4,5:1.
    assert.equal(Math.round(rapportDeContraste('#767676', '#ffffff') * 100) / 100, 4.54);
  });

  it('accepte la notation courte et les majuscules', () => {
    assert.equal(rapportDeContraste('#FFF', '#000'), 21);
  });

  it('refuse ce qui n’est pas une couleur hexadécimale', () => {
    assert.throws(() => rapportDeContraste('rouge', '#000000'));
  });
});

describe('couleursDuBloc', () => {
  const feuille = `
    :root { --fond: #16233f; --texte: var(--couleur-papier); }
    :root[data-contraste='fort'] {
      // Un commentaire
      --fond: #000000;
      --texte: #FFF;
      --ombre: 0 0 1rem rgb(0 0 0 / 50%);
    }
  `;

  it('relève les couleurs hexadécimales du bloc demandé seulement', () => {
    assert.deepEqual(couleursDuBloc(feuille, ":root[data-contraste='fort']"), {
      '--fond': '#000000',
      '--texte': '#FFF',
    });
  });

  it('refuse un bloc introuvable', () => {
    assert.throws(() => couleursDuBloc(feuille, '.absent'));
  });
});

describe('thème à fort contraste', () => {
  const SEUIL = 7;
  const couleurs = couleursDuBloc(
    readFileSync(new URL('../../../styles/_confort.scss', import.meta.url), 'utf8'),
    ":root[data-contraste='fort']",
  );

  // Chaque texte du site, avec les fonds sur lesquels il se pose.
  const COUPLES: readonly (readonly [texte: string, fond: string])[] = [
    ['--texte', '--fond'],
    ['--texte', '--surface'],
    ['--texte', '--surface-creuse'],
    ['--texte-doux', '--fond'],
    ['--texte-doux', '--surface'],
    ['--texte-doux', '--surface-creuse'],
    ['--texte-erreur', '--fond'],
    ['--texte-erreur', '--surface'],
    ['--texte-erreur', '--surface-creuse'],
    ['--action', '--fond'],
    ['--action', '--surface'],
    ['--action', '--surface-creuse'],
    ['--texte-sur-action', '--action'],
    ['--texte-sur-danger', '--danger'],
    ['--couleur-encre', '--couleur-papier'],
    ['--encre-douce', '--couleur-papier'],
  ];

  for (const [texte, fond] of COUPLES) {
    it(`${texte} sur ${fond} atteint ${SEUIL}:1`, () => {
      const rapport = rapportDeContraste(couleurs[texte], couleurs[fond]);
      assert.ok(
        rapport >= SEUIL,
        `${couleurs[texte]} sur ${couleurs[fond]} : ${rapport.toFixed(2)}:1`,
      );
    });
  }
});
