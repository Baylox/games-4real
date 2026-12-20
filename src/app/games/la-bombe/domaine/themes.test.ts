import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, pourChaqueGraine, THEMES } from './aides-test';
import { tirerTheme } from './themes';

describe('tirage du thème', () => {
  it('tire un thème de la liste, quelle que soit la graine', () => {
    pourChaqueGraine((alea, graine) => {
      assert.ok(THEMES.includes(tirerTheme(THEMES, [], alea).theme), `graine ${graine}`);
    });
  });

  it('peut tirer chacun des thèmes', () => {
    const tires = new Set<string>();
    pourChaqueGraine((alea) => tires.add(tirerTheme(THEMES, [], alea).theme));

    assert.equal(tires.size, THEMES.length);
  });

  it('ajoute le thème tiré à l’historique', () => {
    pourChaqueGraine((alea) => {
      const dejaJoues = [THEMES[0], THEMES[3]];
      const { theme, themesJoues } = tirerTheme(THEMES, dejaJoues, alea);

      assert.deepEqual(themesJoues, [...dejaJoues, theme]);
    });
  });

  it('ne rejoue pas un thème tant qu’il en reste de nouveaux', () => {
    pourChaqueGraine((alea, graine) => {
      let dejaJoues: readonly string[] = [];
      for (let manche = 0; manche < THEMES.length; manche++) {
        const { theme, themesJoues } = tirerTheme(THEMES, dejaJoues, alea);
        assert.ok(!dejaJoues.includes(theme), `graine ${graine} : ${theme} rejoué`);
        dejaJoues = themesJoues;
      }
      assert.equal(new Set(dejaJoues).size, THEMES.length);
    });
  });

  it('tire le dernier thème restant quand tous les autres ont été joués', () => {
    pourChaqueGraine((alea) => {
      assert.equal(tirerTheme(THEMES, THEMES.slice(1), alea).theme, THEMES[0]);
    });
  });

  it('repart pour un tour quand tous les thèmes ont été joués, sans rejouer le dernier', () => {
    pourChaqueGraine((alea, graine) => {
      const dejaJoues = [...THEMES];
      const dernier = dejaJoues[dejaJoues.length - 1];
      const { theme, themesJoues } = tirerTheme(THEMES, dejaJoues, alea);

      assert.ok(THEMES.includes(theme), `graine ${graine}`);
      assert.notEqual(theme, dernier, `graine ${graine}`);
      assert.deepEqual(themesJoues, [theme]);
    });
  });

  it('ignore dans l’historique les thèmes qui ne sont plus dans la liste', () => {
    pourChaqueGraine((alea) => {
      const { theme } = tirerTheme(THEMES, ['Un thème retiré', ...THEMES.slice(1)], alea);

      assert.equal(theme, THEMES[0]);
    });
  });

  it('garde dans l’historique les thèmes hors liste quand la liste repart pour un tour', () => {
    pourChaqueGraine((alea, graine) => {
      const horsListe = ['Un thème d’une autre famille', 'Un thème retiré'];
      const dejaJoues = [horsListe[0], ...THEMES.slice(0, 2), horsListe[1], ...THEMES.slice(2)];
      const { theme, themesJoues } = tirerTheme(THEMES, dejaJoues, alea);

      assert.notEqual(theme, THEMES[THEMES.length - 1], `graine ${graine}`);
      assert.deepEqual(themesJoues, [...horsListe, theme], `graine ${graine}`);
    });
  });

  it('ne rejoue pas le dernier thème de la liste, même joué avant un thème hors liste', () => {
    pourChaqueGraine((alea, graine) => {
      const dernier = THEMES[THEMES.length - 1];
      const dejaJoues = [...THEMES, 'Un thème d’une autre famille'];
      const { theme } = tirerTheme(THEMES, dejaJoues, alea);

      assert.notEqual(theme, dernier, `graine ${graine}`);
    });
  });

  it('rejoue l’unique thème d’une liste qui n’en a qu’un', () => {
    const { theme, themesJoues } = tirerTheme(['Un fruit'], ['Un fruit'], () => 0.5);

    assert.equal(theme, 'Un fruit');
    assert.deepEqual(themesJoues, ['Un fruit']);
  });

  it('refuse une liste vide', () => {
    assert.throws(() => tirerTheme([], [], () => 0.5), erreurDeCode('AUCUN_THEME'));
  });

  it('ne modifie ni la liste ni l’historique reçus', () => {
    const dejaJoues = Object.freeze([THEMES[1]]);

    assert.doesNotThrow(() => tirerTheme(THEMES, dejaJoues, () => 0.5));
  });
});
