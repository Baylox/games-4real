import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validerConfiguration } from '../domaine/configuration';
import { DONNEES_INTRUS } from './donnees';

const brut: unknown = JSON.parse(
  readFileSync(fileURLToPath(new URL('../data/paires.json', import.meta.url)), 'utf8'),
);

describe('DONNEES_INTRUS', () => {
  it('reprend exactement le contenu de paires.json', () => {
    assert.deepEqual(DONNEES_INTRUS, brut);
  });

  it('permet une partie avec toutes les catégories cochées', () => {
    const categories = DONNEES_INTRUS.categories.map((categorie) => categorie.id);
    assert.doesNotThrow(() =>
      validerConfiguration(
        { prenoms: ['Alice', 'Bruno', 'Chloé'], nombreIntrus: 1, joueurSansMot: false, categories },
        DONNEES_INTRUS,
      ),
    );
  });
});
