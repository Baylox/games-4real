import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { empreintesDesScriptsEnLigne, fautesDeLaPolitique, lirePolitique } from './csp';

const SCRIPT_EN_LIGNE = "document.body.dataset['pret']='oui'";
const EMPREINTE = `'sha256-${createHash('sha256').update(SCRIPT_EN_LIGNE).digest('base64')}'`;

const POLITIQUE_STRICTE = [
  "default-src 'self'",
  `script-src 'self' ${EMPREINTE}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "media-src 'self' blob:",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

const page = (politique: string | null, corps = ''): string =>
  [
    '<!doctype html><html><head><meta charset="utf-8">',
    politique === null ? '' : `<meta http-equiv="Content-Security-Policy" content="${politique}">`,
    '<script src="main.js" type="module"></script>',
    `</head><body>${corps}</body></html>`,
  ].join('\n');

describe('la politique de sécurité du contenu', () => {
  it('se lit dans la balise meta, directive par directive', () => {
    const politique = lirePolitique(page(POLITIQUE_STRICTE));
    assert.deepEqual(politique?.get('default-src'), ["'self'"]);
    assert.deepEqual(politique?.get('media-src'), ["'self'", 'blob:']);
    assert.deepEqual(politique?.get('form-action'), ["'none'"]);
  });

  it('est absente d’une page sans balise meta', () => {
    assert.equal(lirePolitique(page(null)), null);
    assert.deepEqual(fautesDeLaPolitique(page(null)), [
      'aucune balise meta Content-Security-Policy',
    ]);
  });

  it('donne l’empreinte SHA-256 de chaque script en ligne, pas des scripts chargés', () => {
    const html = page(POLITIQUE_STRICTE, `<script>${SCRIPT_EN_LIGNE}</script>`);
    assert.deepEqual(empreintesDesScriptsEnLigne(html), [EMPREINTE]);
  });

  it('accepte une politique stricte dont les scripts en ligne sont autorisés par empreinte', () => {
    const html = page(POLITIQUE_STRICTE, `<script>${SCRIPT_EN_LIGNE}</script>`);
    assert.deepEqual(fautesDeLaPolitique(html), []);
  });

  it('refuse un script en ligne dont l’empreinte manque', () => {
    const html = page(POLITIQUE_STRICTE, '<script>alert(1)</script>');
    assert.equal(fautesDeLaPolitique(html).length, 1);
    assert.match(fautesDeLaPolitique(html)[0] ?? '', /script en ligne sans empreinte/);
  });

  it('refuse les scripts en ligne autorisés en bloc ou l’évaluation de code', () => {
    for (const mot of ["'unsafe-inline'", "'unsafe-eval'", 'https:', 'data:']) {
      const html = page(POLITIQUE_STRICTE.replace("script-src 'self'", `script-src 'self' ${mot}`));
      assert.deepEqual(fautesDeLaPolitique(html), [`script-src ne doit pas contenir ${mot}`]);
    }
  });

  it('exige les directives qui ne se replient pas sur default-src', () => {
    const sans = (directive: string): string =>
      POLITIQUE_STRICTE.split('; ')
        .filter((morceau) => !morceau.startsWith(`${directive} `))
        .join('; ');
    assert.deepEqual(fautesDeLaPolitique(page(sans('object-src'))), [
      "object-src doit valoir 'none'",
    ]);
    assert.deepEqual(fautesDeLaPolitique(page(sans('base-uri'))), ["base-uri doit valoir 'self'"]);
    assert.deepEqual(fautesDeLaPolitique(page(sans('form-action'))), [
      "form-action doit valoir 'none'",
    ]);
    assert.deepEqual(fautesDeLaPolitique(page(sans('default-src'))), [
      "default-src doit valoir 'self'",
    ]);
  });

  it('se place avant tout script et toute feuille de style', () => {
    const html = page(POLITIQUE_STRICTE).replace(
      '<meta http-equiv',
      '<link rel="stylesheet" href="a.css"><meta http-equiv',
    );
    assert.deepEqual(fautesDeLaPolitique(html), [
      'la balise meta Content-Security-Policy doit précéder les scripts et les styles',
    ]);
  });
});

describe('la page du site', () => {
  const html = readFileSync('src/index.html', 'utf8');

  it('porte une politique stricte, sans faute', () => {
    assert.deepEqual(fautesDeLaPolitique(html), []);
  });

  it('ne garde que les exceptions nécessaires au site', () => {
    const politique = lirePolitique(html);
    // Styles des composants injectés par Angular, image data: de la flèche des menus,
    // voix lues par une URL blob:.
    assert.deepEqual(politique?.get('style-src'), ["'self'", "'unsafe-inline'"]);
    assert.deepEqual(politique?.get('img-src'), ["'self'", 'data:']);
    assert.deepEqual(politique?.get('media-src'), ["'self'", 'blob:']);
    assert.deepEqual(politique?.get('worker-src'), ["'self'"]);
    assert.deepEqual(politique?.get('connect-src'), ["'self'"]);
  });
});
