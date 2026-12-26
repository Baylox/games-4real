import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FAMILLES_BOMBE, famillesProposees, THEMES_BOMBE, themesAJouer } from './donnees';
import { ID_FAMILLE_THEMES, NOM_FAMILLE_THEMES } from './themes-famille';

const brut = JSON.parse(
  readFileSync(fileURLToPath(new URL('../data/themes.json', import.meta.url)), 'utf8'),
) as { familles: { id: string; nom: string; themes: string[] }[] };

const voyages = (): readonly string[] =>
  brut.familles.find((famille) => famille.id === 'voyages')?.themes ?? [];

describe('FAMILLES_BOMBE', () => {
  it('reprend exactement les familles de themes.json', () => {
    assert.deepEqual(FAMILLES_BOMBE, brut.familles);
  });
});

describe('THEMES_BOMBE', () => {
  it('réunit les thèmes de toutes les familles, dans l’ordre du fichier', () => {
    assert.deepEqual(
      THEMES_BOMBE,
      brut.familles.flatMap((famille) => famille.themes),
    );
  });

  it('suffit à dix manches sans rejouer un thème', () => {
    assert.ok(THEMES_BOMBE.length >= 10);
  });
});

describe('themesAJouer', () => {
  const prenoms = ['Alice', 'Bruno', 'Chloé'];

  it('ne propose que les thèmes de la seule famille cochée', () => {
    assert.deepEqual(themesAJouer({ prenoms, manches: 3, familles: ['voyages'] }, []), voyages());
  });

  it('propose tous les thèmes à une partie enregistrée qui ne gardait que « Pour les petits », retirée', () => {
    assert.deepEqual(
      themesAJouer({ prenoms, manches: 3, familles: ['pour-les-petits'] }, []),
      THEMES_BOMBE,
    );
  });

  it('ignore « Pour les petits » dans une partie enregistrée qui gardait aussi d’autres familles', () => {
    assert.deepEqual(
      themesAJouer({ prenoms, manches: 3, familles: ['voyages', 'pour-les-petits'] }, []),
      voyages(),
    );
  });

  it('propose tous les thèmes à une session enregistrée avant les familles', () => {
    assert.deepEqual(themesAJouer({ prenoms, manches: 3 }, []), THEMES_BOMBE);
  });

  describe('avec des thèmes de la famille', () => {
    const GERARD = 'Une manie de tonton Gérard';
    const JULIE = 'Une excuse de Julie pour arriver en retard';
    const DE_LA_FAMILLE = [GERARD, JULIE];

    it('les tire seulement quand leur famille est cochée', () => {
      assert.deepEqual(
        themesAJouer({ prenoms, manches: 3, familles: [ID_FAMILLE_THEMES] }, DE_LA_FAMILLE),
        DE_LA_FAMILLE,
      );
      assert.deepEqual(
        themesAJouer({ prenoms, manches: 3, familles: ['voyages'] }, DE_LA_FAMILLE),
        voyages(),
      );
    });

    it('les joint aux thèmes des autres familles cochées', () => {
      assert.deepEqual(
        themesAJouer(
          { prenoms, manches: 3, familles: [ID_FAMILLE_THEMES, 'voyages'] },
          DE_LA_FAMILLE,
        ),
        [...DE_LA_FAMILLE, ...voyages()],
      );
    });

    it('ne propose pas deux fois un thème écrit aussi dans une famille du jeu', () => {
      const [premier] = voyages();
      assert.deepEqual(
        themesAJouer({ prenoms, manches: 3, familles: [ID_FAMILLE_THEMES, 'voyages'] }, [premier]),
        voyages(),
      );
    });

    it('tire dans les autres familles cochées quand leur famille est devenue vide', () => {
      assert.deepEqual(
        themesAJouer({ prenoms, manches: 3, familles: [ID_FAMILLE_THEMES, 'voyages'] }, []),
        voyages(),
      );
    });

    it('tire dans toutes les familles du jeu quand il ne reste qu’elle, vide', () => {
      assert.deepEqual(
        themesAJouer({ prenoms, manches: 3, familles: [ID_FAMILLE_THEMES] }, []),
        THEMES_BOMBE,
      );
    });

    it('ne les ajoute pas d’office aux parties sans familles ou dont les familles ont disparu', () => {
      assert.deepEqual(themesAJouer({ prenoms, manches: 3 }, DE_LA_FAMILLE), THEMES_BOMBE);
      assert.deepEqual(
        themesAJouer({ prenoms, manches: 3, familles: ['pour-les-petits'] }, DE_LA_FAMILLE),
        THEMES_BOMBE,
      );
    });
  });
});

describe('famillesProposees', () => {
  it('ne propose que les familles du jeu tant que la famille n’a écrit aucun thème', () => {
    assert.deepEqual(famillesProposees([]), FAMILLES_BOMBE);
  });

  it('propose « Thèmes de la famille » en premier dès son premier thème', () => {
    assert.deepEqual(famillesProposees(['Une manie de tonton Gérard']), [
      { id: ID_FAMILLE_THEMES, nom: NOM_FAMILLE_THEMES, themes: ['Une manie de tonton Gérard'] },
      ...FAMILLES_BOMBE,
    ]);
  });
});
