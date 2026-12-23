import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const DOSSIER = 'public/objets';
const KO = 1024;
const poids = (fichier: string): number => statSync(join(DOSSIER, fichier)).size;

interface ReglagesDuCache {
  readonly assetGroups: readonly {
    readonly installMode: string;
    readonly resources: { readonly files: readonly string[] };
  }[];
}

describe('les images des objets', () => {
  const images = readdirSync(DOSSIER);

  it('sont la bombe et les deux calques du téléphone', () => {
    assert.deepEqual([...images].sort(), [
      'bombe.webp',
      'telephone-combine.webp',
      'telephone-corps.webp',
    ]);
  });

  it('restent légères : 60 Ko au plus chacune, 150 Ko au total', () => {
    for (const image of images) {
      assert.ok(poids(image) <= 60 * KO, `${image} pèse ${Math.round(poids(image) / KO)} Ko`);
    }
    const total = images.reduce((somme, image) => somme + poids(image), 0);
    assert.ok(total <= 150 * KO, `${Math.round(total / KO)} Ko au total`);
  });

  it('sont mises en cache dès la première visite, pour jouer hors ligne', () => {
    const reglages = JSON.parse(readFileSync('ngsw-config.json', 'utf8')) as ReglagesDuCache;
    const groupe = reglages.assetGroups.find(({ resources }) =>
      resources.files.includes('/objets/**'),
    );
    assert.equal(groupe?.installMode, 'prefetch');
  });
});
