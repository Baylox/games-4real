import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ajouterThemeFamille,
  ErreurThemesFamille,
  familleDeLaFamille,
  fusionnerThemesFamille,
  ID_FAMILLE_THEMES,
  lireThemesFamille,
  LONGUEUR_MAXIMALE_THEME_FAMILLE,
  MAXIMUM_THEMES_FAMILLE,
  NOM_FAMILLE_THEMES,
  retirerThemeFamille,
  themeEnDouble,
  verifierThemeFamille,
} from './themes-famille';
import { decoderReglages, encoderReglages, type Reglages } from '../../../core/transfert/transfert';
import { configuration, figer, horlogeFigee, mulberry32 } from '../domaine/aides-test';
import type { Configuration } from '../domaine/types';
import { allumer, DEBUT, exploser, jouerJusquALaFin, PLUS_TARD, suivante } from './aides-test';
import { FAMILLES_BOMBE, THEMES_BOMBE, themesAJouer } from './donnees';
import { demarrerSession, mancheSuivante, rejouer } from './session';
import type { SessionBombe } from './types';
import { estSessionBombe } from './validation';

const GERARD = 'Une manie de tonton Gérard';
const JULIE = 'Une excuse de Julie pour arriver en retard';

const themesNumerotes = (nombre: number): string[] =>
  Array.from({ length: nombre }, (_, index) => `Un souvenir numéro ${index + 1}`);

describe('vérifier un thème de la famille', () => {
  it('accepte un thème nouveau', () => {
    assert.equal(verifierThemeFamille([GERARD], JULIE), null);
  });

  it('refuse un thème vide ou fait d’espaces', () => {
    assert.equal(verifierThemeFamille([], ''), 'THEME_VIDE');
    assert.equal(verifierThemeFamille([], '   \t '), 'THEME_VIDE');
  });

  it(`accepte ${LONGUEUR_MAXIMALE_THEME_FAMILLE} caractères, pas un de plus, espaces en trop retirés`, () => {
    const juste = 'a'.repeat(LONGUEUR_MAXIMALE_THEME_FAMILLE);
    assert.equal(LONGUEUR_MAXIMALE_THEME_FAMILLE, 60);
    assert.equal(verifierThemeFamille([], juste), null);
    assert.equal(verifierThemeFamille([], `  ${juste}  `), null);
    assert.equal(verifierThemeFamille([], `${juste}b`), 'THEME_TROP_LONG');
  });

  it('refuse un doublon, sans casse, accents, espaces ni différence d’apostrophe', () => {
    assert.equal(verifierThemeFamille([GERARD], 'une MANIE de  tonton gerard'), 'THEME_EN_DOUBLE');
    assert.equal(verifierThemeFamille(['L’excuse de Paul'], "l'excuse de paul"), 'THEME_EN_DOUBLE');
    assert.equal(themeEnDouble([JULIE, GERARD], ' une manie de tonton gérard '), GERARD);
    assert.equal(themeEnDouble([JULIE], GERARD), null);
  });

  it(`refuse un thème de plus quand la liste en a ${MAXIMUM_THEMES_FAMILLE}`, () => {
    assert.equal(MAXIMUM_THEMES_FAMILLE, 50);
    assert.equal(verifierThemeFamille(themesNumerotes(49), JULIE), null);
    assert.equal(verifierThemeFamille(themesNumerotes(50), JULIE), 'TROP_DE_THEMES');
  });
});

describe('ajouter et retirer un thème de la famille', () => {
  it('ajoute le thème nettoyé à la fin de la liste, sans toucher à l’ancienne', () => {
    const avant = [GERARD];
    const apres = ajouterThemeFamille(avant, '  Une excuse   de Julie pour arriver en retard ');

    assert.deepEqual(apres, [GERARD, JULIE]);
    assert.deepEqual(avant, [GERARD]);
  });

  it('refuse un thème qui ne respecte pas les règles, avec son code', () => {
    assert.throws(
      () => ajouterThemeFamille([GERARD], GERARD.toUpperCase()),
      (erreur: unknown) =>
        erreur instanceof ErreurThemesFamille && erreur.code === 'THEME_EN_DOUBLE',
    );
    assert.throws(
      () => ajouterThemeFamille(themesNumerotes(MAXIMUM_THEMES_FAMILLE), JULIE),
      (erreur: unknown) =>
        erreur instanceof ErreurThemesFamille && erreur.code === 'TROP_DE_THEMES',
    );
  });

  it('retire le thème à la position donnée', () => {
    assert.deepEqual(retirerThemeFamille([GERARD, JULIE], 0), [JULIE]);
    assert.deepEqual(retirerThemeFamille([GERARD, JULIE], 5), [GERARD, JULIE]);
  });
});

describe('relire les thèmes de la famille enregistrés', () => {
  it('relit une liste valide', () => {
    assert.deepEqual(lireThemesFamille([GERARD, JULIE]), [GERARD, JULIE]);
  });

  it('donne une liste vide pour une valeur absente ou abîmée', () => {
    for (const valeur of [null, undefined, 'cassé', 42, { theme: GERARD }]) {
      assert.deepEqual(lireThemesFamille(valeur), [], String(valeur));
    }
  });

  it('oublie les entrées qui ne respectent pas les règles, et garde les autres', () => {
    assert.deepEqual(
      lireThemesFamille([GERARD, 3, '', 'x'.repeat(61), GERARD.toLowerCase(), '  ' + JULIE]),
      [GERARD, JULIE],
    );
  });

  it(`ne garde que les ${MAXIMUM_THEMES_FAMILLE} premiers thèmes`, () => {
    assert.deepEqual(lireThemesFamille(themesNumerotes(60)), themesNumerotes(50));
  });
});

describe('la famille « Thèmes de la famille »', () => {
  it('n’existe pas tant qu’elle n’a aucun thème', () => {
    assert.equal(familleDeLaFamille([]), null);
  });

  it('porte ses thèmes dès le premier', () => {
    assert.deepEqual(familleDeLaFamille([GERARD]), {
      id: ID_FAMILLE_THEMES,
      nom: NOM_FAMILLE_THEMES,
      themes: [GERARD],
    });
    assert.equal(NOM_FAMILLE_THEMES, 'Thèmes de la famille');
  });

  it('garde l’ordre des thèmes', () => {
    assert.deepEqual(familleDeLaFamille([GERARD, JULIE])?.themes, [GERARD, JULIE]);
    assert.deepEqual(familleDeLaFamille([JULIE, GERARD])?.themes, [JULIE, GERARD]);
  });
});

describe('reprendre une partie après un changement des thèmes de la famille', () => {
  const configurationAvec = (familles: readonly string[]): Configuration =>
    configuration({ manches: 3, familles });

  /** La partie a tiré un thème de la famille, puis s'est arrêtée sur l'explosion de la manche. */
  function partieSurUnThemeDeLaFamille(familles: readonly string[]): SessionBombe {
    const session = figer(
      demarrerSession(
        configurationAvec(familles),
        themesAJouer(configurationAvec(familles), [GERARD]),
        [],
        // Le premier des thèmes à jouer : celui de la famille, en tête.
        () => 0,
        horlogeFigee(DEBUT),
      ),
    );
    assert.equal(session.theme, GERARD);
    return exploser(allumer(session));
  }

  it('se relit même si le thème en cours a été retiré', () => {
    const relue: unknown = JSON.parse(
      JSON.stringify(partieSurUnThemeDeLaFamille([ID_FAMILLE_THEMES])),
    );

    assert.equal(estSessionBombe(relue), true);
  });

  it('tire la manche suivante dans les autres familles cochées une fois la famille vidée', () => {
    const session = partieSurUnThemeDeLaFamille([ID_FAMILLE_THEMES, 'voyages']);
    const voyages = FAMILLES_BOMBE.find((famille) => famille.id === 'voyages')?.themes ?? [];

    const suivante = mancheSuivante(
      session,
      themesAJouer(session.configuration, []),
      mulberry32(3),
      horlogeFigee(session.dernierGeste + PLUS_TARD),
    );

    assert.ok(voyages.includes(suivante.theme), suivante.theme);
  });

  it('tire dans toutes les familles du jeu quand la famille vidée était la seule cochée', () => {
    const fin = jouerJusquALaFin(suivante(partieSurUnThemeDeLaFamille([ID_FAMILLE_THEMES])));

    const nouvelle = rejouer(
      fin,
      themesAJouer(fin.configuration, []),
      mulberry32(5),
      horlogeFigee(fin.dernierGeste + PLUS_TARD),
    );

    assert.ok(THEMES_BOMBE.includes(nouvelle.theme), nouvelle.theme);
  });
});

describe('fusionner des thèmes venus d’un autre téléphone', () => {
  const REVEILLON = 'Un plat de réveillon raté';

  it('ajoute les thèmes apportés après ceux du téléphone', () => {
    assert.deepEqual(fusionnerThemesFamille([GERARD], [JULIE, REVEILLON]), {
      themes: [GERARD, JULIE, REVEILLON],
      ajoutes: 2,
      deja: 0,
      enTrop: 0,
      maximum: MAXIMUM_THEMES_FAMILLE,
    });
  });

  it('ne crée aucun doublon, même écrit avec une autre casse, d’autres accents ou apostrophes', () => {
    const resultat = fusionnerThemesFamille(
      [GERARD, 'Le jeu de l’oie'],
      ['UNE MANIE DE TONTON GERARD', "Le jeu de l'oie", REVEILLON],
    );

    assert.deepEqual(resultat.themes, [GERARD, 'Le jeu de l’oie', REVEILLON]);
    assert.equal(resultat.ajoutes, 1);
    assert.equal(resultat.deja, 2);
    assert.equal(resultat.enTrop, 0);
  });

  it('compte comme déjà là un thème apporté deux fois', () => {
    const resultat = fusionnerThemesFamille([], [JULIE, JULIE.toLowerCase()]);

    assert.deepEqual(resultat.themes, [JULIE]);
    assert.equal(resultat.ajoutes, 1);
    assert.equal(resultat.deja, 1);
  });

  it(`s’arrête à ${MAXIMUM_THEMES_FAMILLE} thèmes et compte ceux qui n’ont pas trouvé de place`, () => {
    const presents = themesNumerotes(MAXIMUM_THEMES_FAMILLE - 1);

    const resultat = fusionnerThemesFamille(presents, [GERARD, presents[0], JULIE, REVEILLON]);

    assert.equal(resultat.themes.length, MAXIMUM_THEMES_FAMILLE);
    assert.equal(resultat.themes.at(-1), GERARD);
    assert.equal(resultat.ajoutes, 1);
    assert.equal(resultat.deja, 1);
    assert.equal(resultat.enTrop, 2);
  });

  it('ne change pas la liste du téléphone', () => {
    const presents = [GERARD];

    fusionnerThemesFamille(presents, [JULIE]);

    assert.deepEqual(presents, [GERARD]);
  });

  it('ne change rien quand rien n’est apporté', () => {
    assert.deepEqual(fusionnerThemesFamille([GERARD], []), {
      themes: [GERARD],
      ajoutes: 0,
      deja: 0,
      enTrop: 0,
      maximum: MAXIMUM_THEMES_FAMILLE,
    });
  });
});

describe('thèmes de la famille emportés sur un autre téléphone', () => {
  const REGLAGES: Reglages = {
    joueurs: ['Alice', 'Bruno'],
    enPause: [],
    motsFamille: [],
    preferences: {
      affichageMot: 'maintenir',
      sons: true,
      vibrations: false,
      grandTexte: false,
      fortContraste: null,
    },
  };

  /** Ces textes n'emportent ni mot ni alibi : seuls les thèmes passent par les règles de La bombe. */
  const lecteurs = {
    mots: (): [string, string][] => [],
    themes: lireThemesFamille,
    alibis: (): string[] => [],
  };

  /** Un texte bien formé, avec des thèmes que le téléphone d'origine n'aurait pas dû laisser passer. */
  function texteAvecThemes(t: unknown): string {
    return encoderReglages({ ...REGLAGES, themesFamille: t as string[] });
  }

  it('retrouve les thèmes apportés, remis en forme', () => {
    const resultat = decoderReglages(
      texteAvecThemes(['  Une manie de   tonton Gérard ', JULIE]),
      lecteurs,
    );

    assert.ok(resultat.ok);
    assert.deepEqual(resultat.reglages.themesFamille, [GERARD, JULIE]);
  });

  it('refuse le texte entier pour un seul thème qui ne respecte pas les règles', () => {
    for (const t of [
      [GERARD, GERARD.toUpperCase()],
      [GERARD, '  '],
      ['x'.repeat(LONGUEUR_MAXIMALE_THEME_FAMILLE + 1)],
      themesNumerotes(MAXIMUM_THEMES_FAMILLE + 1),
      [GERARD, 42],
      GERARD,
    ]) {
      const resultat = decoderReglages(texteAvecThemes(t), lecteurs);
      assert.deepEqual(resultat, { ok: false, erreur: 'TEXTE_ABIME' }, JSON.stringify(t));
    }
  });
});
