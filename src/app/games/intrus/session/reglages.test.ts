import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { validerConfiguration } from '../domaine/configuration';
import type { Configuration } from '../domaine/types';
import { CLE_MOTS_FAMILLE_INTRUS, CLE_REGLAGES_INTRUS } from './cles';
import { DONNEES_INTRUS } from './donnees';
import { donneesAvecFamille, ID_CATEGORIE_FAMILLE } from './mots-famille';
import {
  categoriesRetenues,
  configurationRetenue,
  enregistrerReglages,
  lireReglages,
  REGLAGES_PAR_DEFAUT,
} from './reglages';

const CATEGORIES_DU_JEU = DONNEES_INTRUS.categories.map((categorie) => categorie.id);
const [PREMIERE, DEUXIEME] = CATEGORIES_DU_JEU;
const SIX = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid'];
const CINQ = SIX.slice(0, 5);
const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

/** Deux intrus, tous les rôles et toutes les variantes : il faut au moins neuf joueurs. */
const TOUT_EN_OPTION: Configuration = {
  prenoms: ['Zoé', 'Yann', 'Xavier', 'Willy', 'Victor', 'Ursule', 'Tom', 'Sam'],
  nombreIntrus: 2,
  joueurSansMot: true,
  dindon: true,
  inseparables: true,
  intrusLeSait: true,
  contrainteDuTour: true,
  minuteurDiscussion: 2,
  voteSecret: true,
  indicesChronometres: true,
  enqueteur: true,
  categories: [DEUXIEME],
};

describe('réglages de L’intrus retenus sur l’appareil', () => {
  it('propose les réglages habituels sur un appareil neuf : 1 intrus, ni rôle ni variante, les mots du jeu', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), {
      nombreIntrus: 1,
      joueurSansMot: false,
      dindon: false,
      inseparables: false,
      intrusLeSait: false,
      contrainteDuTour: false,
      minuteurDiscussion: null,
      voteSecret: false,
      indicesChronometres: false,
      enqueteur: false,
      categories: CATEGORIES_DU_JEU,
    });
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), REGLAGES_PAR_DEFAUT);
  });

  it('retient les rôles, les variantes et les catégories de la partie lancée, sans les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, TOUT_EN_OPTION);

    const attendus = {
      nombreIntrus: 2,
      joueurSansMot: true,
      dindon: true,
      inseparables: true,
      intrusLeSait: true,
      contrainteDuTour: true,
      minuteurDiscussion: 2,
      voteSecret: true,
      indicesChronometres: true,
      enqueteur: true,
      categories: [DEUXIEME],
    };
    assert.deepEqual(lireReglages(stockage), attendus);
    assert.deepEqual(stockage.lire<unknown>(CLE_REGLAGES_INTRUS, null, quelconque), {
      ...attendus,
      categoriesConnues: CATEGORIES_DU_JEU,
    });
  });

  it('lit « L’intrus le sait » comme décochée dans des réglages enregistrés avant l’option', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_INTRUS, { nombreIntrus: 1, dindon: true, contrainteDuTour: true });

    assert.equal(lireReglages(stockage).intrusLeSait, false);
    assert.equal(lireReglages(stockage).dindon, true);
  });

  it('lit le vote secret comme décoché dans des réglages enregistrés avant l’option', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_INTRUS, { nombreIntrus: 1, dindon: true, minuteurDiscussion: 2 });

    assert.equal(lireReglages(stockage).voteSecret, false);
    assert.equal(lireReglages(stockage).minuteurDiscussion, 2);
  });

  it('lit les indices chronométrés comme décochés dans des réglages enregistrés avant l’option, ou illisibles', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_INTRUS, { nombreIntrus: 1, voteSecret: true });
    assert.equal(lireReglages(stockage).indicesChronometres, false);

    stockage.ecrire(CLE_REGLAGES_INTRUS, { indicesChronometres: 'oui' });
    assert.equal(lireReglages(stockage).indicesChronometres, false);
  });

  it('lit l’enquêteur comme décoché dans des réglages enregistrés avant l’option, ou illisibles', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_INTRUS, { nombreIntrus: 1, voteSecret: true });
    assert.equal(lireReglages(stockage).enqueteur, false);

    stockage.ecrire(CLE_REGLAGES_INTRUS, { enqueteur: 1 });
    assert.equal(lireReglages(stockage).enqueteur, false);
  });

  describe('enquêteur retenu', () => {
    it('le reprend avec le vote secret quand les joueurs présents le permettent', () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_INTRUS, { enqueteur: true, voteSecret: true });

      assert.equal(configurationRetenue(stockage, CINQ)?.enqueteur, true);
    });

    it('le laisse de côté sans le vote secret, ou avec trop peu de joueurs', () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_INTRUS, { enqueteur: true, voteSecret: false });
      assert.equal(configurationRetenue(stockage, CINQ)?.enqueteur, false);

      stockage.ecrire(CLE_REGLAGES_INTRUS, { enqueteur: true, voteSecret: true });
      assert.equal(configurationRetenue(stockage, SIX.slice(0, 4))?.enqueteur, false);
    });
  });

  it('remplace par décoché un vote secret illisible', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_INTRUS, { voteSecret: 'oui' });

    assert.equal(lireReglages(stockage).voteSecret, false);
  });

  it('retient l’absence de minuteur', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { ...TOUT_EN_OPTION, minuteurDiscussion: undefined });

    assert.equal(lireReglages(stockage).minuteurDiscussion, null);
  });

  it('ne remplace par défaut que les valeurs abîmées, une à une', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_INTRUS, {
      nombreIntrus: 2,
      joueurSansMot: 'oui',
      dindon: true,
      inseparables: 1,
      intrusLeSait: 'oui',
      contrainteDuTour: true,
      minuteurDiscussion: 7,
      categories: [PREMIERE, 3],
    });

    assert.deepEqual(lireReglages(stockage), {
      ...REGLAGES_PAR_DEFAUT,
      nombreIntrus: 2,
      dindon: true,
      contrainteDuTour: true,
    });
  });

  it('ignore une valeur illisible', () => {
    for (const valeur of [null, 'deux', [2], { nombreIntrus: 0 }, { nombreIntrus: 1.5 }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_INTRUS, valeur);

      assert.deepEqual(lireReglages(stockage), REGLAGES_PAR_DEFAUT, JSON.stringify(valeur));
    }
  });

  describe('catégories ajoutées au jeu depuis la dernière partie', () => {
    const NOUVELLES = ['la-france-et-ses-cliches', 'annees-80-a-2000', 'situations-de-la-vie'];
    const ANCIENNES = CATEGORIES_DU_JEU.filter((id) => !NOUVELLES.includes(id));
    const lues = (reglages: object): readonly string[] => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_INTRUS, reglages);
      return categoriesRetenues(lireReglages(stockage).categories, DONNEES_INTRUS);
    };

    it('arrivent cochées sur un appareil qui gardait tout', () => {
      assert.deepEqual(lues({ categories: ANCIENNES }), CATEGORIES_DU_JEU);
      assert.deepEqual(
        lues({ categories: [PREMIERE], categoriesConnues: [PREMIERE] }),
        CATEGORIES_DU_JEU,
      );
    });

    it('arrivent cochées sur un appareil qui n’avait écarté que quelques catégories', () => {
      const gardees = ANCIENNES.filter((id) => id !== 'star-wars' && id !== 'heroic-fantasy');

      assert.deepEqual(
        lues({ categories: gardees }),
        CATEGORIES_DU_JEU.filter((id) => id !== 'star-wars' && id !== 'heroic-fantasy'),
      );
    });

    it('ne s’ajoutent pas à un choix étroit', () => {
      assert.deepEqual(lues({ categories: ['star-wars'] }), ['star-wars']);
    });

    it('restent décochées une fois écartées', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, { ...TOUT_EN_OPTION, categories: ANCIENNES });

      assert.deepEqual(lireReglages(stockage).categories, ANCIENNES);
    });
  });

  describe('catégories retenues', () => {
    it('écarte les catégories qui n’existent plus, dans l’ordre des données', () => {
      assert.deepEqual(categoriesRetenues([DEUXIEME, 'disparue', PREMIERE], DONNEES_INTRUS), [
        PREMIERE,
        DEUXIEME,
      ]);
    });

    it('retombe sur les mots du jeu quand il n’en reste aucune', () => {
      assert.deepEqual(categoriesRetenues(['disparue'], DONNEES_INTRUS), CATEGORIES_DU_JEU);
      assert.deepEqual(categoriesRetenues([], DONNEES_INTRUS), CATEGORIES_DU_JEU);
    });

    it('écarte l’ancienne catégorie « Pour les petits », retirée du jeu', () => {
      assert.deepEqual(categoriesRetenues(['pour-les-petits'], DONNEES_INTRUS), CATEGORIES_DU_JEU);
      assert.deepEqual(categoriesRetenues(['pour-les-petits', 'a-table'], DONNEES_INTRUS), [
        'a-table',
      ]);
    });

    it('garde les mots de la famille tant qu’il en reste', () => {
      const donnees = donneesAvecFamille(DONNEES_INTRUS, [['Pépé', 'Mémé']]);

      assert.deepEqual(categoriesRetenues([ID_CATEGORIE_FAMILLE], donnees), [ID_CATEGORIE_FAMILLE]);
      assert.deepEqual(
        categoriesRetenues([ID_CATEGORIE_FAMILLE], DONNEES_INTRUS),
        CATEGORIES_DU_JEU,
      );
    });
  });

  describe('configuration d’une nouvelle partie', () => {
    it('reprend tous les réglages retenus quand les joueurs présents les permettent', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, TOUT_EN_OPTION);
      const joueurs = [...SIX, 'Gaston', 'Hugo', 'Inès'];

      const configuration = configurationRetenue(stockage, joueurs);

      assert.deepEqual(configuration, { ...TOUT_EN_OPTION, prenoms: joueurs });
      assert.doesNotThrow(() => validerConfiguration(configuration!, DONNEES_INTRUS));
    });

    it('retombe sur la valeur par défaut de chaque réglage devenu impossible, sans erreur', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, TOUT_EN_OPTION);

      const configuration = configurationRetenue(stockage, CINQ);

      assert.deepEqual(configuration, {
        prenoms: CINQ,
        nombreIntrus: 1,
        joueurSansMot: true,
        dindon: false,
        inseparables: false,
        intrusLeSait: true,
        contrainteDuTour: true,
        minuteurDiscussion: 2,
        voteSecret: true,
        indicesChronometres: true,
        enqueteur: true,
        categories: [DEUXIEME],
      });
      assert.doesNotThrow(() => validerConfiguration(configuration!, DONNEES_INTRUS));
    });

    it('part des réglages habituels sur un appareil neuf, sans champ de minuteur', () => {
      assert.deepEqual(configurationRetenue(creerStockageEnMemoire(), CINQ), {
        prenoms: CINQ,
        nombreIntrus: 1,
        joueurSansMot: false,
        dindon: false,
        inseparables: false,
        intrusLeSait: false,
        contrainteDuTour: false,
        voteSecret: false,
        indicesChronometres: false,
        enqueteur: false,
        categories: CATEGORIES_DU_JEU,
      });
    });

    it('reprend les mots de la famille enregistrés sur l’appareil', () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, [['Pépé', 'Mémé']]);
      enregistrerReglages(stockage, { ...TOUT_EN_OPTION, categories: [ID_CATEGORIE_FAMILLE] });

      assert.deepEqual(configurationRetenue(stockage, CINQ)?.categories, [ID_CATEGORIE_FAMILLE]);
    });

    it('revient aux catégories du jeu quand les réglages ne gardaient que « Pour les petits », retirée', () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_INTRUS, {
        ...REGLAGES_PAR_DEFAUT,
        categories: ['pour-les-petits'],
      });

      const configuration = configurationRetenue(stockage, CINQ);

      assert.deepEqual(configuration?.categories, CATEGORIES_DU_JEU);
      assert.doesNotThrow(() => validerConfiguration(configuration!, DONNEES_INTRUS));
    });

    it('ne monte aucune partie quand les joueurs présents ne permettent pas le jeu', () => {
      const stockage = creerStockageEnMemoire();

      assert.equal(configurationRetenue(stockage, ['Alice', 'Bruno']), null);
      assert.equal(configurationRetenue(stockage, ['Alice', 'alice', 'Bruno']), null);
    });
  });
});
