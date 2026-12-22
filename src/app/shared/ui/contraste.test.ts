import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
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

describe('lecture facile', () => {
  const feuille = readFileSync(new URL('../../../styles/_confort.scss', import.meta.url), 'utf8');
  const SELECTEUR = ":root[data-lecture-facile]:not([data-contraste='fort'])";
  const couleurs = couleursDuBloc(feuille, SELECTEUR);
  const FOND = '#16233f';
  const FOND_CREUX = '#0f1a30';
  const SURFACE = '#1d2d4f';

  it('adoucit le contraste habituel sans descendre sous 7:1 pour le texte, 4,5:1 pour le texte doux', () => {
    assert.ok(rapportDeContraste(couleurs['--texte'], FOND) < rapportDeContraste('#fbf6ea', FOND));
    for (const fond of [FOND, FOND_CREUX, SURFACE]) {
      assert.ok(rapportDeContraste(couleurs['--texte'], fond) >= 7, `texte sur ${fond}`);
      assert.ok(rapportDeContraste(couleurs['--texte-doux'], fond) >= 4.5, `doux sur ${fond}`);
    }
    assert.ok(rapportDeContraste(couleurs['--couleur-encre'], couleurs['--couleur-papier']) >= 7);
  });

  it('écrit tout sans empattement et espace lettres, mots et lignes', () => {
    const debut = feuille.indexOf(':root[data-lecture-facile] {');
    const bloc = feuille.slice(debut, feuille.indexOf('\n}', debut));
    assert.match(bloc, /--police-titre:\s*var\(--police-texte\)/);
    const lettres = Number(/letter-spacing:\s*([\d.]+)em/.exec(bloc)?.[1]);
    assert.ok(lettres >= 0.05 && lettres <= 0.12, `lettres : ${lettres}em`);
    assert.ok(Number(/word-spacing:\s*([\d.]+)em/.exec(bloc)?.[1]) >= 0.1);
    assert.ok(Number(/--interligne:\s*([\d.]+)/.exec(bloc)?.[1]) > 1.5);
  });
});

/** Toutes les feuilles de style du site. */
const feuillesDeStyle = (): string[] => {
  const src = new URL('../../../', import.meta.url);
  return readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((chemin) => chemin.endsWith('.scss'))
    .map((chemin) => join(src.pathname, chemin));
};

describe('affichage par défaut', () => {
  it('n’emploie ni italique ni texte tout en capitales, plus lents à lire', () => {
    const fautives = feuillesDeStyle().filter((chemin) =>
      /font-style:\s*italic|text-transform:\s*uppercase/.test(readFileSync(chemin, 'utf8')),
    );
    assert.deepEqual(fautives, []);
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

describe('champ texte au repos, thème par défaut', () => {
  const SEUIL = 3;
  const jetons = readFileSync(new URL('../../../styles/_jetons.scss', import.meta.url), 'utf8');
  const formulaires = readFileSync(
    new URL('../../../styles/_formulaires.scss', import.meta.url),
    'utf8',
  );
  const palette = couleursDuBloc(jetons, ':root');

  // Couleur d'une variable du thème, en suivant les alias « var(--…) » jusqu'à la palette.
  function couleur(variable: string): string {
    if (palette[variable] !== undefined) {
      return palette[variable];
    }
    const alias = new RegExp(`${variable}\\s*:\\s*var\\((--[\\w-]+)\\)\\s*;`).exec(jetons)?.[1];
    assert.ok(alias, `Variable « ${variable} » introuvable dans les jetons`);
    return couleur(alias);
  }

  // Déclarations propres à .saisie, avant ses blocs imbriqués (:focus-visible, erreur…).
  const debut = formulaires.indexOf('.saisie {');
  const declarations = formulaires.slice(debut, formulaires.indexOf('&', debut));
  const bordure = /^\s*border\s*:\s*([^;]+);/m.exec(declarations)?.[1] ?? '';

  it('dessine une bordure au repos, pas une bordure transparente', () => {
    assert.match(bordure, /var\(--[\w-]+\)/, `bordure au repos : « ${bordure} »`);
  });

  for (const fond of ['--fond', '--surface']) {
    it(`la bordure au repos atteint ${SEUIL}:1 sur ${fond}`, () => {
      const variable = /var\((--[\w-]+)\)/.exec(bordure)?.[1] ?? '';
      assert.ok(variable, `bordure au repos : « ${bordure} »`);
      const rapport = rapportDeContraste(couleur(variable), couleur(fond));
      assert.ok(rapport >= SEUIL, `${variable} sur ${fond} : ${rapport.toFixed(2)}:1`);
    });
  }

  it('épaissit le contour au focus pour le distinguer du repos', () => {
    const focus = formulaires.indexOf('&:focus-visible {', debut);
    const bloc = formulaires.slice(focus, formulaires.indexOf('}', focus));
    assert.match(bloc, /border-color\s*:\s*var\(--focus\)/);
    assert.match(bloc, /box-shadow\s*:[^;]*var\(--focus\)/);
  });
});
