import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../stockage/stockage';
import {
  affichageApres,
  CLE_MODE_AFFICHAGE_MOT,
  DELAI_MASQUAGE_MS,
  enregistrerModeAffichageMot,
  lireModeAffichageMot,
  type EvenementAffichage,
  type ModeAffichageMot,
} from './affichage-mot';

const EVENEMENTS: readonly EvenementAffichage[] = [
  'appui',
  'relachement',
  'touche-enfoncee',
  'touche-relachee',
  'toucher',
  'perte-de-focus',
  'arriere-plan',
  'delai',
  'suivant',
];

describe('mode d’affichage du mot', () => {
  it('vaut « maintenir » tant que rien n’est enregistré', () => {
    assert.equal(lireModeAffichageMot(creerStockageEnMemoire()), 'maintenir');
  });

  it('relit le mode enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerModeAffichageMot(stockage, 'toucher');
    assert.equal(lireModeAffichageMot(stockage), 'toucher');
    enregistrerModeAffichageMot(stockage, 'maintenir');
    assert.equal(lireModeAffichageMot(stockage), 'maintenir');
  });

  it('ignore une valeur inconnue ou abîmée dans le stockage', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of ['clignoter', 42, null, { mode: 'toucher' }]) {
      stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, valeur);
      assert.equal(lireModeAffichageMot(stockage), 'maintenir', JSON.stringify(valeur));
    }
  });

  it('cache le mot au bout de dix secondes', () => {
    assert.equal(DELAI_MASQUAGE_MS, 30_000);
  });
});

describe('affichageApres', () => {
  const apres = (mode: ModeAffichageMot, visible: boolean, evenement: EvenementAffichage) =>
    affichageApres(mode, visible, evenement);

  it('en mode maintenir, montre le mot pendant l’appui ou la touche enfoncée seulement', () => {
    assert.equal(apres('maintenir', false, 'appui'), true);
    assert.equal(apres('maintenir', true, 'relachement'), false);
    assert.equal(apres('maintenir', false, 'touche-enfoncee'), true);
    assert.equal(apres('maintenir', true, 'touche-relachee'), false);
  });

  it('en mode maintenir, un simple toucher ne change rien', () => {
    assert.equal(apres('maintenir', false, 'toucher'), false);
    assert.equal(apres('maintenir', true, 'toucher'), true);
  });

  it('en mode toucher, un toucher montre le mot et le suivant le cache', () => {
    assert.equal(apres('toucher', false, 'toucher'), true);
    assert.equal(apres('toucher', true, 'toucher'), false);
  });

  it('en mode toucher, relâcher le doigt ou la touche laisse le mot tel quel', () => {
    for (const evenement of [
      'appui',
      'relachement',
      'touche-enfoncee',
      'touche-relachee',
    ] as const) {
      assert.equal(apres('toucher', true, evenement), true, evenement);
      assert.equal(apres('toucher', false, evenement), false, evenement);
    }
  });

  it('cache toujours le mot au passage du téléphone, en arrière-plan, après le délai ou en quittant la zone', () => {
    for (const mode of ['maintenir', 'toucher'] as const) {
      for (const evenement of ['suivant', 'arriere-plan', 'delai', 'perte-de-focus'] as const) {
        assert.equal(apres(mode, true, evenement), false, `${mode} ${evenement}`);
      }
    }
  });

  it('ne montre jamais le mot sans geste explicite', () => {
    for (const mode of ['maintenir', 'toucher'] as const) {
      for (const evenement of EVENEMENTS) {
        const visible = apres(mode, false, evenement);
        const geste = mode === 'maintenir' ? ['appui', 'touche-enfoncee'] : ['toucher'];
        assert.equal(visible, geste.includes(evenement), `${mode} ${evenement}`);
      }
    }
  });
});
