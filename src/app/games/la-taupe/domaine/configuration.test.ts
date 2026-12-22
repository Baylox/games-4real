import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AVEC_EMMA, configuration, erreurDeCode } from './aides-test';
import {
  echangerLesPlaces,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MINUTES_PAR_DEFAUT,
  MINUTES_POSSIBLES,
  tirerLesPlaces,
  validerConfiguration,
} from './configuration';
import type { Minutes } from './types';

const HUIT = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

describe('configuration de La taupe', () => {
  it('se joue de 4 à 8 : quatre à l’échiquier, les autres jurés', () => {
    assert.equal(JOUEURS_MINIMUM, 4);
    assert.equal(JOUEURS_MAXIMUM, 8);
    assert.doesNotThrow(() => validerConfiguration(configuration()));
    assert.doesNotThrow(() => validerConfiguration(configuration({ prenoms: HUIT })));
  });

  it('propose 5, 10 ou 15 minutes par camp, 10 d’office', () => {
    assert.deepEqual(MINUTES_POSSIBLES, [5, 10, 15]);
    assert.equal(MINUTES_PAR_DEFAUT, 10);
    assert.throws(
      () => validerConfiguration(configuration({ minutes: 7 as Minutes })),
      erreurDeCode('TEMPS_INVALIDE'),
    );
  });

  it('refuse trois joueurs, neuf joueurs, un prénom vide ou deux fois le même joueur', () => {
    const cas = [
      [['A', 'B', 'C'], 'PAS_ASSEZ_DE_JOUEURS'],
      [[...HUIT, 'I'], 'TROP_DE_JOUEURS'],
      [['A', 'B', 'C', ' '], 'PRENOM_VIDE'],
      [['Léa', 'Bruno', 'Tom', 'léa '], 'MEME_JOUEUR'],
    ] as const;
    for (const [prenoms, code] of cas) {
      assert.throws(() => validerConfiguration(configuration({ prenoms })), erreurDeCode(code));
    }
  });

  it('échange deux places : choisir quelqu’un déjà assis ne perd personne', () => {
    assert.deepEqual(echangerLesPlaces(AVEC_EMMA, 0, 'Emma'), [
      'Emma',
      'Bruno',
      'Tom',
      'Chloé',
      'Léa',
    ]);
    assert.deepEqual(echangerLesPlaces(AVEC_EMMA, 1, 'Tom'), [
      'Léa',
      'Tom',
      'Bruno',
      'Chloé',
      'Emma',
    ]);
    assert.deepEqual(echangerLesPlaces(AVEC_EMMA, 1, 'Inconnu'), AVEC_EMMA);
  });

  it('tire les places au sort : toute la table, sans perdre ni doubler personne', () => {
    const vus = new Set<string>();
    let graine = 7;
    const alea = (): number => (graine = (graine * 16_807) % 2_147_483_647) / 2_147_483_647;
    for (let essai = 0; essai < 200; essai += 1) {
      const places = tirerLesPlaces(AVEC_EMMA, alea);
      assert.deepEqual([...places].sort(), [...AVEC_EMMA].sort());
      vus.add(places[4]);
    }
    assert.equal(vus.size, AVEC_EMMA.length, 'chacun est juré à son tour');
  });
});
