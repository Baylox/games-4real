import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { nomDuTitre, precisionDuTitre } from './libelles-titres';

describe('libellés des titres de la soirée', () => {
  it('nomme chaque titre', () => {
    assert.equal(nomDuTitre('meilleur-menteur'), 'Meilleur menteur');
    assert.equal(nomDuTitre('demasque-le-plus-vite'), 'Démasqué le plus vite');
    assert.equal(nomDuTitre('bouc-emissaire'), 'Bouc émissaire');
    assert.equal(nomDuTitre('increvable'), 'Increvable');
  });

  it('précise le compte au singulier', () => {
    assert.equal(precisionDuTitre('meilleur-menteur', 1), '1 victoire en intrus');
    assert.equal(precisionDuTitre('demasque-le-plus-vite', 1), '1 fois dès le premier vote');
    assert.equal(precisionDuTitre('bouc-emissaire', 1), '1 élimination en civil');
    assert.equal(precisionDuTitre('increvable', 1), '1 partie sans élimination');
  });

  it('accorde au pluriel à partir de deux', () => {
    assert.equal(precisionDuTitre('meilleur-menteur', 3), '3 victoires en intrus');
    assert.equal(precisionDuTitre('demasque-le-plus-vite', 2), '2 fois dès le premier vote');
    assert.equal(precisionDuTitre('bouc-emissaire', 2), '2 éliminations en civil');
    assert.equal(precisionDuTitre('increvable', 4), '4 parties sans élimination');
  });
});
