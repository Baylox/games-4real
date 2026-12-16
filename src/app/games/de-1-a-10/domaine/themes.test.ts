import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, pourChaqueGraine, SUJETS, THEMES } from './aides-test';
import { tirerTheme } from './themes';

describe('tirage du thème', () => {
  it('tire un thème de la liste, avec ses deux bornes, quelle que soit la graine', () => {
    pourChaqueGraine((alea, graine) => {
      assert.ok(THEMES.includes(tirerTheme(THEMES, [], alea).theme), `graine ${graine}`);
    });
  });

  it('peut tirer chacun des thèmes', () => {
    const tires = new Set<string>();
    pourChaqueGraine((alea) => tires.add(tirerTheme(THEMES, [], alea).theme.sujet));

    assert.equal(tires.size, THEMES.length);
  });

  it('ajoute le sujet du thème tiré à l’historique', () => {
    pourChaqueGraine((alea) => {
      const dejaJoues = [SUJETS[0], SUJETS[3]];
      const { theme, themesJoues } = tirerTheme(THEMES, dejaJoues, alea);

      assert.deepEqual(themesJoues, [...dejaJoues, theme.sujet]);
    });
  });

  it('ne rejoue pas un thème tant qu’il en reste de nouveaux', () => {
    pourChaqueGraine((alea, graine) => {
      let dejaJoues: readonly string[] = [];
      for (let manche = 0; manche < THEMES.length; manche++) {
        const { theme, themesJoues } = tirerTheme(THEMES, dejaJoues, alea);
        assert.ok(!dejaJoues.includes(theme.sujet), `graine ${graine} : ${theme.sujet} rejoué`);
        dejaJoues = themesJoues;
      }

      assert.equal(new Set(dejaJoues).size, THEMES.length);
    });
  });

  it('tire le dernier thème restant quand tous les autres ont été joués', () => {
    pourChaqueGraine((alea) => {
      assert.equal(tirerTheme(THEMES, SUJETS.slice(1), alea).theme, THEMES[0]);
    });
  });

  it('repart pour un tour quand tous les thèmes ont été joués, sans rejouer le dernier', () => {
    pourChaqueGraine((alea, graine) => {
      const dernier = SUJETS[SUJETS.length - 1];
      const { theme, themesJoues } = tirerTheme(THEMES, [...SUJETS], alea);

      assert.ok(THEMES.includes(theme), `graine ${graine}`);
      assert.notEqual(theme.sujet, dernier, `graine ${graine}`);
      assert.deepEqual(themesJoues, [theme.sujet]);
    });
  });

  it('ignore dans l’historique les thèmes qui ne sont plus dans la liste', () => {
    pourChaqueGraine((alea) => {
      const { theme } = tirerTheme(THEMES, ['Un thème retiré', ...SUJETS.slice(1)], alea);

      assert.equal(theme, THEMES[0]);
    });
  });

  it('rejoue l’unique thème d’une liste qui n’en a qu’un', () => {
    const seul = [THEMES[0]];
    const { theme, themesJoues } = tirerTheme(seul, [SUJETS[0]], () => 0.5);

    assert.equal(theme, THEMES[0]);
    assert.deepEqual(themesJoues, [SUJETS[0]]);
  });

  it('refuse une liste vide', () => {
    assert.throws(() => tirerTheme([], [], () => 0.5), erreurDeCode('AUCUN_THEME'));
  });

  it('ne modifie ni la liste ni l’historique reçus', () => {
    const dejaJoues = Object.freeze([SUJETS[1]]);

    assert.doesNotThrow(() => tirerTheme(THEMES, dejaJoues, () => 0.5));
  });
});
