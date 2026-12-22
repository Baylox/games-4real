import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GROUPES_DE_JEUX, grouperLesJeux, type FamilleDeJeu } from './groupes';
import { JEUX_DISPONIBLES } from './registre';

const jeu = (id: string, famille: FamilleDeJeu) => ({ id, famille });

describe('groupes de jeux de l’accueil', () => {
  it('range les jeux en trois groupes : les jeux, les échecs, puis les autres jeux', () => {
    assert.deepEqual(
      GROUPES_DE_JEUX.map((groupe) => [groupe.famille, groupe.titre]),
      [
        ['soiree', 'Les jeux'],
        ['echecs', 'Les échecs'],
        ['autres', 'Les autres jeux'],
      ],
    );
  });

  it('suit l’ordre des groupes et garde, dans chaque groupe, l’ordre du registre', () => {
    const groupes = grouperLesJeux([
      jeu('a', 'autres'),
      jeu('e1', 'echecs'),
      jeu('s1', 'soiree'),
      jeu('e2', 'echecs'),
      jeu('s2', 'soiree'),
    ]);

    assert.deepEqual(
      groupes.map((groupe) => [groupe.famille, groupe.titre, groupe.jeux.map((j) => j.id)]),
      [
        ['soiree', 'Les jeux', ['s1', 's2']],
        ['echecs', 'Les échecs', ['e1', 'e2']],
        ['autres', 'Les autres jeux', ['a']],
      ],
    );
  });

  it('n’affiche pas un groupe sans jeu', () => {
    const groupes = grouperLesJeux([jeu('s1', 'soiree'), jeu('a', 'autres')]);

    assert.deepEqual(
      groupes.map((groupe) => groupe.famille),
      ['soiree', 'autres'],
    );
  });

  it('place chaque jeu du registre dans son groupe', () => {
    assert.deepEqual(
      grouperLesJeux(JEUX_DISPONIBLES).map((groupe) => [
        groupe.titre,
        groupe.jeux.map((j) => j.titre),
      ]),
      [
        [
          'Les jeux',
          [
            'L’intrus',
            'La bombe',
            'Les faussaires',
            'Les complices',
            'Les filous',
            'Ne quittez pas',
          ],
        ],
        ['Les échecs', ['La pendule d’échecs', 'Échec et paire', 'Échecs au dé', 'La taupe']],
        ['Les autres jeux', ['Le grain de sable']],
      ],
    );
  });
});
