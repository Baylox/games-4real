import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode } from './aides-test';
import {
  AJOUT_PAR_DEFAUT,
  AJOUTS_POSSIBLES,
  estAjout,
  estMinutes,
  configurationDeRevanche,
  inverserLesCouleurs,
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MINUTES_PAR_DEFAUT,
  MINUTES_POSSIBLES,
  validerConfiguration,
} from './configuration';

describe('configuration de La pendule d’échecs', () => {
  it('se lance avec 2 à 12 joueurs présents, dont deux jouent', () => {
    assert.equal(JOUEURS_MINIMUM, 2);
    assert.equal(JOUEURS_MAXIMUM, 12);
  });

  it('propose 1, 3, 5, 10, 15 ou 30 minutes, 5 par défaut', () => {
    assert.deepEqual(MINUTES_POSSIBLES, [1, 3, 5, 10, 15, 30]);
    assert.equal(MINUTES_PAR_DEFAUT, 5);
  });

  it('propose aucun ajout, 2 ou 5 secondes après chaque coup, aucun par défaut', () => {
    assert.deepEqual(AJOUTS_POSSIBLES, [0, 2, 5]);
    assert.equal(AJOUT_PAR_DEFAUT, 0);
  });

  it('reconnaît ses temps et ses ajouts, et refuse le reste', () => {
    for (const minutes of MINUTES_POSSIBLES) {
      assert.equal(estMinutes(minutes), true, String(minutes));
    }
    for (const autre of [0, 2, 4, 60, 5.5, '5', null, undefined]) {
      assert.equal(estMinutes(autre), false, String(autre));
    }
    for (const ajout of AJOUTS_POSSIBLES) {
      assert.equal(estAjout(ajout), true, String(ajout));
    }
    for (const autre of [1, 3, 10, -2, '2', null]) {
      assert.equal(estAjout(autre), false, String(autre));
    }
  });

  it('accepte l’exemple : Léa 15 minutes avec les blancs, Bruno 5 avec les noirs', () => {
    assert.doesNotThrow(() => validerConfiguration(configuration()));
    assert.doesNotThrow(() => validerConfiguration(configuration({ ajout: 5 })));
  });

  it('refuse autre chose que deux joueurs', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa'] })),
      erreurDeCode('DEUX_JOUEURS_ATTENDUS'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa', 'Bruno', 'Tom'] })),
      erreurDeCode('DEUX_JOUEURS_ATTENDUS'),
    );
  });

  it('refuse un prénom vide, ou le même joueur des deux côtés, sans tenir compte de la casse', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa', '  '] })),
      erreurDeCode('PRENOM_VIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: ['Léa', 'léa '] })),
      erreurDeCode('MEME_JOUEUR'),
    );
  });

  it('refuse un temps ou un ajout qui n’est pas proposé', () => {
    assert.throws(
      () => validerConfiguration(configuration({ minutes: [15, 4 as never] })),
      erreurDeCode('TEMPS_INVALIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ minutes: [15] as never })),
      erreurDeCode('TEMPS_INVALIDE'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ ajout: 3 as never })),
      erreurDeCode('AJOUT_INVALIDE'),
    );
  });

  it('accepte l’option « Armageddon », cochée ou non', () => {
    validerConfiguration(configuration({ armageddon: true }));
    validerConfiguration(configuration({ armageddon: false }));
  });

  it('garde l’option « Armageddon » en inversant les couleurs', () => {
    assert.equal(inverserLesCouleurs(configuration({ armageddon: true })).armageddon, true);
  });

  it('inverse les couleurs : chacun garde son temps', () => {
    assert.deepEqual(inverserLesCouleurs(configuration({ ajout: 2 })), {
      prenoms: ['Bruno', 'Léa'],
      minutes: [5, 15],
      ajout: 2,
    });
  });

  it('avec « Armageddon », inverse les joueurs mais laisse les temps aux couleurs', () => {
    assert.deepEqual(inverserLesCouleurs(configuration({ minutes: [10, 5], armageddon: true })), {
      prenoms: ['Bruno', 'Léa'],
      minutes: [10, 5],
      ajout: 0,
      armageddon: true,
    });
  });
});

describe('la configuration de la revanche', () => {
  it('sans « Armageddon », inverse les couleurs : chacun garde son temps', () => {
    assert.deepEqual(configurationDeRevanche(configuration({ minutes: [10, 5] })), {
      prenoms: ['Bruno', 'Léa'],
      minutes: [5, 10],
      ajout: 0,
    });
  });

  it('avec « Armageddon », inverse les joueurs mais laisse les temps aux couleurs', () => {
    assert.deepEqual(
      configurationDeRevanche(configuration({ minutes: [10, 5], armageddon: true })),
      { prenoms: ['Bruno', 'Léa'], minutes: [10, 5], ajout: 0, armageddon: true },
    );
  });
});
