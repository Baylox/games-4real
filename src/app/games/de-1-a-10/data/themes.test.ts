import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHEMIN = fileURLToPath(new URL('./themes.json', import.meta.url));

/** Longueur au-delà de laquelle un sujet ne tient plus lisiblement sur un petit téléphone. */
const LONGUEUR_MAXIMALE_DU_SUJET = 45;
const LONGUEUR_MAXIMALE_D_UNE_BORNE = 24;
/** Un mot plus long serait coupé lettre par lettre sur un écran de 360 px en grand texte. */
const LONGUEUR_MAXIMALE_D_UN_MOT = 14;
const MINIMUM_DE_THEMES = 60;

interface ThemeBrut {
  readonly sujet: string;
  readonly petit: string;
  readonly grand: string;
}

function charger(): { themes: unknown } {
  return JSON.parse(readFileSync(CHEMIN, 'utf8'));
}

function themes(): ThemeBrut[] {
  return charger().themes as ThemeBrut[];
}

function textes(): string[] {
  return themes().flatMap((theme) => [theme.sujet, theme.petit, theme.grand]);
}

/** Sans casse, sans accents, sans ponctuation : deux écritures du même sujet se confondent. */
const normaliser = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

describe('données themes.json de De 1 à 10', () => {
  it('est un JSON valide de la forme { themes: [...] }', () => {
    const donnees = charger();

    assert.ok(donnees !== null && typeof donnees === 'object' && !Array.isArray(donnees));
    assert.ok(Array.isArray(donnees.themes));
  });

  it(`contient au moins ${MINIMUM_DE_THEMES} thèmes`, () => {
    assert.ok(themes().length >= MINIMUM_DE_THEMES, `${themes().length} thèmes`);
  });

  it('donne à chaque thème un sujet et ses deux bornes, rien d’autre', () => {
    for (const theme of themes()) {
      assert.deepEqual(
        Object.keys(theme).sort(),
        ['grand', 'petit', 'sujet'],
        JSON.stringify(theme),
      );
    }
  });

  it('n’a que des textes non vides, sans espaces superflus', () => {
    for (const texte of textes()) {
      assert.equal(typeof texte, 'string');
      assert.ok(texte.length > 0);
      assert.equal(texte, texte.trim(), texte);
      assert.doesNotMatch(texte, /\s{2,}/, texte);
    }
  });

  it('ne contient aucun sujet en double, même avec une casse ou des accents différents', () => {
    const vus = new Map<string, string>();
    for (const { sujet } of themes()) {
      const cle = normaliser(sujet);
      assert.ok(!vus.has(cle), `« ${sujet} » fait doublon avec « ${vus.get(cle)} »`);
      vus.set(cle, sujet);
    }
  });

  it('oppose deux bornes différentes dans chaque thème', () => {
    for (const theme of themes()) {
      assert.notEqual(normaliser(theme.petit), normaliser(theme.grand), theme.sujet);
    }
  });

  it('a des sujets et des bornes courts', () => {
    for (const theme of themes()) {
      assert.ok(
        theme.sujet.length <= LONGUEUR_MAXIMALE_DU_SUJET,
        `${theme.sujet.length} caractères : ${theme.sujet}`,
      );
      for (const borne of [theme.petit, theme.grand]) {
        assert.ok(
          borne.length <= LONGUEUR_MAXIMALE_D_UNE_BORNE,
          `${borne.length} caractères : ${borne}`,
        );
      }
    }
  });

  it('n’a aucun mot trop long pour un petit écran', () => {
    for (const texte of textes()) {
      for (const mot of texte.split(/[\s-]+/)) {
        assert.ok(mot.length <= LONGUEUR_MAXIMALE_D_UN_MOT, `« ${mot} » dans « ${texte} »`);
      }
    }
  });

  it('écrit chaque sujet comme une étiquette : majuscule au début, pas de point à la fin', () => {
    for (const { sujet } of themes()) {
      assert.match(sujet, /^\p{Lu}/u, sujet);
      assert.doesNotMatch(sujet, /[.!?…:;,]$/, sujet);
    }
  });

  it('commence chaque borne par son article, pour dire « du pire au plus beau »', () => {
    for (const theme of themes()) {
      for (const borne of [theme.petit, theme.grand]) {
        assert.match(borne, /^(le |la |les |l’)\p{Ll}/u, `${theme.sujet} : ${borne}`);
        assert.doesNotMatch(borne, /[.!?…:;,]$/, borne);
      }
    }
  });

  it('n’écrit aucun chiffre : seuls les numéros secrets en portent', () => {
    for (const texte of textes()) {
      assert.doesNotMatch(texte, /\d/, texte);
    }
  });

  it('respecte la typographie française : apostrophe courbe, guillemets français', () => {
    for (const texte of textes()) {
      assert.doesNotMatch(texte, /['"]/, texte);
    }
  });

  it('reprend l’exemple des règles du jeu', () => {
    assert.deepEqual(
      themes().find((theme) => theme.sujet === 'Un cadeau de Noël'),
      { sujet: 'Un cadeau de Noël', petit: 'le pire', grand: 'le plus beau' },
    );
  });
});
