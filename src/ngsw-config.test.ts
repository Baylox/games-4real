import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { Generator, type Config, type Filesystem } from '@angular/service-worker/config';

/**
 * Fichiers d’un build de production, tels que les écrit `ng build` : les polices de
 * `@fontsource` arrivent dans `media/`, en `woff2` et, pour Young Serif, en `woff` de repli.
 */
const FICHIERS_DU_BUILD = [
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icone-192.png',
  '/styles-ABCD1234.css',
  '/main-ABCD1234.js',
  '/chunk-ABCD1234.js',
  '/media/figtree-latin-wght-normal-ABCD1234.woff2',
  '/media/figtree-latin-ext-wght-normal-ABCD1234.woff2',
  '/media/young-serif-latin-400-normal-ABCD1234.woff2',
  '/media/young-serif-latin-400-normal-EFGH5678.woff',
  '/media/young-serif-latin-ext-400-normal-ABCD1234.woff2',
  '/media/young-serif-latin-ext-400-normal-EFGH5678.woff',
];

const systemeDeFichiers: Filesystem = {
  list: () => Promise.resolve(FICHIERS_DU_BUILD),
  read: () => Promise.resolve(''),
  hash: () => Promise.resolve('0'),
  write: () => Promise.resolve(),
};

interface GroupeDuManifeste {
  name: string;
  installMode: 'prefetch' | 'lazy';
  urls: string[];
}

/** Produit le `ngsw.json` que le build tirerait de `ngsw-config.json`. */
async function manifeste(): Promise<GroupeDuManifeste[]> {
  const configuration = JSON.parse(readFileSync('ngsw-config.json', 'utf8')) as Config;
  const resultat = (await new Generator(systemeDeFichiers, '/').process(configuration)) as {
    assetGroups: GroupeDuManifeste[];
  };
  return resultat.assetGroups;
}

async function urlsPrechargees(): Promise<string[]> {
  return (await manifeste())
    .filter((groupe) => groupe.installMode === 'prefetch')
    .flatMap((groupe) => groupe.urls);
}

describe('ngsw-config.json', () => {
  it('précharge les quatre polices woff2, les seules que lit un navigateur à service worker', async () => {
    const polices = (await urlsPrechargees()).filter((url) => url.endsWith('.woff2'));

    assert.equal(polices.length, 4);
  });

  it('ne met en cache aucune police woff, repli inutile derrière le woff2', async () => {
    const urls = (await manifeste()).flatMap((groupe) => groupe.urls);

    assert.deepEqual(
      urls.filter((url) => url.endsWith('.woff')),
      [],
    );
  });

  it('précharge toujours la page, le manifeste, les icônes, les styles et les scripts', async () => {
    const urls = await urlsPrechargees();

    for (const attendu of [
      '/index.html',
      '/manifest.webmanifest',
      '/favicon.svg',
      '/icone-192.png',
      '/styles-ABCD1234.css',
      '/main-ABCD1234.js',
      '/chunk-ABCD1234.js',
    ]) {
      assert.ok(urls.includes(attendu), `${attendu} doit être préchargé`);
    }
  });
});
