import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GROUPES_DE_JEUX, grouperLesJeux, type FamilleDeJeu } from './groupes';
import { JEUX_DISPONIBLES } from './registre';

const jeu = (id: string, famille: FamilleDeJeu) => ({ id, famille });

describe('groupes de jeux de l’accueil', () => {
  it('range les jeux par envie et par matériel, avec une phrase pour chaque groupe', () => {
    assert.deepEqual(
      GROUPES_DE_JEUX.map((groupe) => [groupe.famille, groupe.titre]),
      [
        ['menteurs', 'Qui ment\u00a0?'],
        ['cartes', 'Avec un jeu de cartes'],
        ['vite', 'Vite joués'],
        ['echiquier', 'Avec un échiquier'],
      ],
    );
    for (const { titre, resume } of GROUPES_DE_JEUX) {
      assert.match(resume, /^[A-ZÀ-Ý].*\.$/, titre);
      assert.ok(resume.length <= 60, titre);
    }
  });

  it('suit l’ordre des groupes et garde, dans chaque groupe, l’ordre du registre', () => {
    const groupes = grouperLesJeux([
      jeu('v', 'vite'),
      jeu('e1', 'echiquier'),
      jeu('m1', 'menteurs'),
      jeu('e2', 'echiquier'),
      jeu('m2', 'menteurs'),
    ]);

    assert.deepEqual(
      groupes.map((groupe) => [groupe.famille, groupe.jeux.map((j) => j.id)]),
      [
        ['menteurs', ['m1', 'm2']],
        ['vite', ['v']],
        ['echiquier', ['e1', 'e2']],
      ],
    );
  });

  it('place chaque jeu du registre dans son groupe', () => {
    assert.deepEqual(
      grouperLesJeux(JEUX_DISPONIBLES).map((groupe) => [
        groupe.titre,
        groupe.jeux.map((j) => j.titre),
      ]),
      [
        ['Qui ment\u00a0?', ['L’intrus', 'Les faussaires', 'Les complices', 'Ne quittez pas']],
        ['Avec un jeu de cartes', ['Les filous']],
        ['Vite joués', ['La bombe', 'Le grain de sable']],
        [
          'Avec un échiquier',
          ['La taupe', 'Échec et paire', 'Échecs au dé', 'La pendule d’échecs'],
        ],
      ],
    );
  });
});
