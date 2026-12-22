import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { choisirScenarios, lireSortieGitHub } from './e2e-cibles';

const SPECS = [
  'e2e/accueil.spec.ts',
  'e2e/intrus.spec.ts',
  'e2e/la-bombe.spec.ts',
  'e2e/les-complices.spec.ts',
];

describe('choisirScenarios', () => {
  it('un fichier d’un jeu lance seulement les scénarios de ce jeu', () => {
    assert.deepEqual(
      choisirScenarios(['src/app/games/la-bombe/ui/partie/partie.component.ts'], SPECS),
      { mode: 'cibles', specs: ['e2e/la-bombe.spec.ts'] },
    );
  });

  it('un fichier de scénarios modifié lance ce fichier', () => {
    assert.deepEqual(choisirScenarios(['e2e/les-complices.spec.ts'], SPECS), {
      mode: 'cibles',
      specs: ['e2e/les-complices.spec.ts'],
    });
  });

  it('deux jeux touchés : leurs deux fichiers, triés et sans doublon', () => {
    assert.deepEqual(
      choisirScenarios(
        [
          'src/app/games/les-complices/domaine/manche.ts',
          'e2e/intrus.spec.ts',
          'src/app/games/intrus/libelles.ts',
        ],
        SPECS,
      ),
      { mode: 'cibles', specs: ['e2e/intrus.spec.ts', 'e2e/les-complices.spec.ts'] },
    );
  });

  it('un jeu sans fichier de scénarios lance toute la suite', () => {
    assert.deepEqual(choisirScenarios(['src/app/games/nouveau-jeu/registre.ts'], SPECS), {
      mode: 'complet',
      specs: [],
    });
  });

  it('un jeu retiré, dossier et scénarios supprimés, lance toute la suite', () => {
    for (const fichier of [
      'src/app/games/la-guirlande/ui/partie/partie-guirlande.component.ts',
      'e2e/la-guirlande.spec.ts',
    ]) {
      assert.deepEqual(
        choisirScenarios([fichier, 'e2e/intrus.spec.ts'], SPECS),
        { mode: 'complet', specs: [] },
        fichier,
      );
    }
  });

  it('un fichier commun aux jeux lance toute la suite', () => {
    for (const fichier of [
      'src/app/games/registre.ts',
      'src/app/shared/bouton.component.ts',
      'src/app/core/stockage.ts',
      'src/styles.scss',
      'e2e/aides.ts',
      'public/manifest.webmanifest',
      'package.json',
      'package-lock.json',
      'playwright.config.ts',
      'angular.json',
      '.github/workflows/ci.yml',
      'scripts/e2e-cibles.ts',
    ]) {
      assert.deepEqual(choisirScenarios([fichier], SPECS), { mode: 'complet', specs: [] }, fichier);
    }
  });

  it('un fichier commun l’emporte sur des fichiers de jeu', () => {
    assert.deepEqual(
      choisirScenarios(['src/app/games/la-bombe/x.ts', 'src/app/core/stockage.ts'], SPECS),
      { mode: 'complet', specs: [] },
    );
  });

  it('documentation seule : aucun scénario', () => {
    assert.deepEqual(
      choisirScenarios(['README.md', 'CLAUDE.md', '.github/pull_request_template.md'], SPECS),
      { mode: 'aucun', specs: [] },
    );
  });

  it('aucun fichier modifié : aucun scénario', () => {
    assert.deepEqual(choisirScenarios([], SPECS), { mode: 'aucun', specs: [] });
  });
});

describe('lireSortieGitHub', () => {
  it('écrit le mode et la liste des fichiers séparés par des espaces', () => {
    assert.equal(
      lireSortieGitHub({ mode: 'cibles', specs: ['e2e/intrus.spec.ts', 'e2e/la-bombe.spec.ts'] }),
      'mode=cibles\nspecs=e2e/intrus.spec.ts e2e/la-bombe.spec.ts\n',
    );
  });
});
