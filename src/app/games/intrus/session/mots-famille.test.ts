import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validerConfiguration } from '../domaine/configuration';
import {
  configuration,
  copieProfonde,
  DONNEES,
  mulberry32,
  pourChaqueGraine,
} from '../domaine/aides-test';
import type { Paire } from '../domaine/types';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { decoderReglages, encoderReglages, type Reglages } from '../../../core/transfert/transfert';
import { CLE_MOTS_FAMILLE_INTRUS } from './cles';
import {
  ajouterPaireFamille,
  donneesAvecFamille,
  ErreurMotsFamille,
  fusionnerMotsFamille,
  ID_CATEGORIE_FAMILLE,
  LONGUEUR_MAXIMALE_MOT_FAMILLE,
  lirePairesFamille,
  MAXIMUM_PAIRES_FAMILLE,
  memeMot,
  NOM_CATEGORIE_FAMILLE,
  nettoyerMot,
  paireEnDouble,
  rejouerAvecFamille,
  retirerPaireFamille,
  verifierPaireFamille,
  type CodeErreurMotsFamille,
} from './mots-famille';
import { demarrerSession } from './session';
import type { SessionIntrus } from './types';
import { estSessionIntrus } from './validation';

const MAMIE: Paire = ['Mamie Jeanne', 'Tata Odile'];
const VACANCES: Paire = ['La Baule', 'Arcachon'];

const refus = (code: CodeErreurMotsFamille) => (erreur: unknown) =>
  erreur instanceof ErreurMotsFamille && erreur.code === code;

function centPaires(): Paire[] {
  return Array.from({ length: MAXIMUM_PAIRES_FAMILLE }, (_, i) => [`Mot ${i}`, `Autre ${i}`]);
}

/** Mène la session jusqu'à l'écran de fin, sans se soucier de qui gagne. */
function terminer(session: SessionIntrus): SessionIntrus {
  const partie = { ...session.partie, statut: 'terminee', vainqueur: 'civils' } as const;
  return { ...session, partie, etape: { phase: 'fin' } };
}

describe('mots de la famille : écriture d’un mot', () => {
  it('retire les espaces en trop autour et à l’intérieur du mot', () => {
    assert.equal(nettoyerMot('  Mamie   Jeanne '), 'Mamie Jeanne');
  });

  it('compare deux mots sans tenir compte de la casse, des accents ni des espaces en trop', () => {
    assert.equal(memeMot('Pépé', 'pepe'), true);
    assert.equal(memeMot(' La  Baule', 'la baule '), true);
    assert.equal(memeMot('Noël', 'NOEL'), true);
    assert.equal(memeMot('Pépé', 'Pépère'), false);
  });
});

describe('mots de la famille : règles d’une paire', () => {
  it('accepte deux mots remplis et distincts', () => {
    assert.deepEqual(verifierPaireFamille([], 'Mamie Jeanne', 'Tata Odile'), {
      premier: null,
      second: null,
    });
  });

  it('refuse un mot vide, sous le champ concerné', () => {
    assert.deepEqual(verifierPaireFamille([], '', 'Tata Odile'), {
      premier: 'MOT_VIDE',
      second: null,
    });
    assert.deepEqual(verifierPaireFamille([], 'Mamie', '   '), {
      premier: null,
      second: 'MOT_VIDE',
    });
    assert.deepEqual(verifierPaireFamille([], '', ''), {
      premier: 'MOT_VIDE',
      second: 'MOT_VIDE',
    });
  });

  it('accepte trois mots, en refuse quatre', () => {
    assert.equal(verifierPaireFamille([], 'Galette des rois', 'Bûche').premier, null);
    assert.equal(verifierPaireFamille([], 'La galette des rois', 'Bûche').premier, 'TROP_DE_MOTS');
    assert.equal(verifierPaireFamille([], 'Bûche', 'Un deux trois quatre').second, 'TROP_DE_MOTS');
  });

  it('ne compte pas les espaces en trop comme des mots', () => {
    assert.equal(verifierPaireFamille([], '  Galette   des  rois ', 'Bûche').premier, null);
  });

  it(`accepte ${LONGUEUR_MAXIMALE_MOT_FAMILLE} caractères, en refuse un de plus`, () => {
    const juste = 'a'.repeat(LONGUEUR_MAXIMALE_MOT_FAMILLE);
    assert.equal(LONGUEUR_MAXIMALE_MOT_FAMILLE, 30);
    assert.equal(verifierPaireFamille([], juste, 'Bûche').premier, null);
    assert.equal(verifierPaireFamille([], `${juste}a`, 'Bûche').premier, 'MOT_TROP_LONG');
    assert.equal(verifierPaireFamille([], 'Bûche', `${juste}a`).second, 'MOT_TROP_LONG');
  });

  it('mesure la longueur sans les espaces en trop', () => {
    const juste = 'a'.repeat(LONGUEUR_MAXIMALE_MOT_FAMILLE);
    assert.equal(verifierPaireFamille([], `   ${juste}   `, 'Bûche').premier, null);
  });

  it('refuse deux mots identiques, sans tenir compte de la casse, des accents ni des espaces', () => {
    for (const [premier, second] of [
      ['Pépé', 'Pépé'],
      ['Pépé', 'pepe'],
      ['La Baule', ' la   baule '],
    ]) {
      assert.deepEqual(
        verifierPaireFamille([], premier, second),
        { premier: null, second: 'MOTS_IDENTIQUES' },
        `${premier} / ${second}`,
      );
    }
  });

  it('refuse une paire déjà écrite, même inversée ou écrite autrement', () => {
    for (const [premier, second] of [
      ['Mamie Jeanne', 'Tata Odile'],
      ['Tata Odile', 'Mamie Jeanne'],
      ['mamie jeanne', 'TATA  ODILE'],
    ]) {
      assert.deepEqual(
        verifierPaireFamille([MAMIE], premier, second),
        { premier: null, second: 'PAIRE_EN_DOUBLE' },
        `${premier} / ${second}`,
      );
    }
  });

  it('accepte une paire qui ne partage qu’un mot avec une autre', () => {
    assert.deepEqual(verifierPaireFamille([MAMIE], 'Mamie Jeanne', 'Papi Louis'), {
      premier: null,
      second: null,
    });
  });

  it('retrouve la paire déjà écrite, pour la nommer dans le message', () => {
    assert.deepEqual(paireEnDouble([VACANCES, MAMIE], 'tata odile', 'MAMIE JEANNE'), MAMIE);
    assert.equal(paireEnDouble([VACANCES], 'Mamie Jeanne', 'Tata Odile'), null);
  });
});

describe('mots de la famille : liste des paires', () => {
  it('ajoute la paire nettoyée à la fin de la liste, sans toucher à la liste reçue', () => {
    const avant: readonly Paire[] = Object.freeze([MAMIE]);

    assert.deepEqual(ajouterPaireFamille(avant, '  La   Baule ', 'Arcachon'), [MAMIE, VACANCES]);
    assert.deepEqual(avant, [MAMIE]);
  });

  it('garde la casse et les accents écrits', () => {
    assert.deepEqual(ajouterPaireFamille([], 'Pépé Éric', 'tonton RENÉ'), [
      ['Pépé Éric', 'tonton RENÉ'],
    ]);
  });

  it('lève le refus du premier mot avant celui du second', () => {
    assert.throws(() => ajouterPaireFamille([], '', ''), refus('MOT_VIDE'));
    assert.throws(() => ajouterPaireFamille([], 'Pépé', 'pepe'), refus('MOTS_IDENTIQUES'));
    assert.throws(
      () => ajouterPaireFamille([MAMIE], 'Tata Odile', 'Mamie Jeanne'),
      refus('PAIRE_EN_DOUBLE'),
    );
  });

  it(`s’arrête à ${MAXIMUM_PAIRES_FAMILLE} paires`, () => {
    const pleine = centPaires();

    assert.equal(MAXIMUM_PAIRES_FAMILLE, 100);
    assert.equal(ajouterPaireFamille(pleine.slice(1), 'Mamie', 'Tata').length, 100);
    assert.throws(() => ajouterPaireFamille(pleine, 'Mamie', 'Tata'), refus('TROP_DE_PAIRES'));
  });

  it('retire la paire à la position donnée', () => {
    assert.deepEqual(retirerPaireFamille([MAMIE, VACANCES], 0), [VACANCES]);
    assert.deepEqual(retirerPaireFamille([MAMIE, VACANCES], 1), [MAMIE]);
  });

  it('ne retire rien à une position qui n’existe pas', () => {
    for (const position of [-1, 2, 0.5, Number.NaN]) {
      assert.deepEqual(retirerPaireFamille([MAMIE, VACANCES], position), [MAMIE, VACANCES]);
    }
  });
});

describe('mots de la famille : lecture tolérante', () => {
  it('ne trouve aucune paire dans une valeur absente ou illisible', () => {
    for (const valeur of [undefined, null, 'paires', 3, {}, { paires: [MAMIE] }, true]) {
      assert.deepEqual(lirePairesFamille(valeur), [], JSON.stringify(valeur));
    }
  });

  it('relit les paires enregistrées, dans l’ordre', () => {
    assert.deepEqual(lirePairesFamille(copieProfonde([MAMIE, VACANCES])), [MAMIE, VACANCES]);
  });

  it('oublie les entrées qui ne sont pas des paires valides, et garde les autres', () => {
    const valeur = [
      MAMIE,
      ['Seul'],
      ['Un', 'Deux', 'Trois'],
      [1, 2],
      'texte',
      null,
      ['Pépé', 'pepe'],
      ['', 'Vide'],
      ['Tata Odile', 'Mamie Jeanne'],
      ['Un deux trois quatre', 'Cinq'],
      VACANCES,
    ];

    assert.deepEqual(lirePairesFamille(valeur), [MAMIE, VACANCES]);
  });

  it(`ne garde que les ${MAXIMUM_PAIRES_FAMILLE} premières paires`, () => {
    const trop = [...centPaires(), ['En', 'Trop']];

    assert.deepEqual(lirePairesFamille(trop), centPaires());
  });

  it('se lit depuis le stockage, sous une clé propre à L’intrus', () => {
    const stockage = creerStockageEnMemoire();
    const lire = (): readonly Paire[] =>
      lirePairesFamille(
        stockage.lire<unknown>(CLE_MOTS_FAMILLE_INTRUS, null, (v): v is unknown => v !== undefined),
      );

    assert.match(CLE_MOTS_FAMILLE_INTRUS, /^intrus:/);
    assert.deepEqual(lire(), []);
    stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, [MAMIE]);
    assert.deepEqual(lire(), [MAMIE]);
    stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, 'n’importe quoi');
    assert.deepEqual(lire(), []);
  });
});

describe('mots de la famille : fusion avec les mots du jeu', () => {
  it('laisse les données du jeu telles quelles sans paire de la famille', () => {
    assert.equal(donneesAvecFamille(DONNEES, []), DONNEES);
  });

  it('ajoute la catégorie « Mots de la famille » en premier, sans toucher aux autres', () => {
    const donnees = donneesAvecFamille(DONNEES, [MAMIE, VACANCES]);

    assert.deepEqual(donnees.categories[0], {
      id: ID_CATEGORIE_FAMILLE,
      nom: NOM_CATEGORIE_FAMILLE,
      paires: [MAMIE, VACANCES],
    });
    assert.equal(NOM_CATEGORIE_FAMILLE, 'Mots de la famille');
    assert.deepEqual(donnees.categories.slice(1), DONNEES.categories);
  });

  it('n’entre pas en conflit avec une catégorie du jeu', () => {
    assert.ok(DONNEES.categories.every((categorie) => categorie.id !== ID_CATEGORIE_FAMILLE));
  });

  it('permet de jouer les mots de la famille seuls dès la première paire', () => {
    assert.doesNotThrow(() =>
      validerConfiguration(
        configuration({ categories: [ID_CATEGORIE_FAMILLE] }),
        donneesAvecFamille(DONNEES, [MAMIE]),
      ),
    );
  });

  it('tire les paires de la famille comme les autres, avec le même historique', () => {
    const donnees = donneesAvecFamille(DONNEES, [MAMIE, VACANCES]);
    const reglages = configuration({ categories: [ID_CATEGORIE_FAMILLE] });

    pourChaqueGraine((alea, graine) => {
      const premiere = demarrerSession(reglages, donnees, [], alea);
      const seconde = demarrerSession(reglages, donnees, premiere.pairesJouees, alea);

      assert.equal(premiere.partie.paire.idCategorie, ID_CATEGORIE_FAMILLE, `graine ${graine}`);
      assert.notEqual(
        seconde.partie.paire.identifiant,
        premiere.partie.paire.identifiant,
        `graine ${graine}`,
      );
      assert.deepEqual(
        [...seconde.pairesJouees].sort(),
        [
          `${ID_CATEGORIE_FAMILLE}:La Baule/Arcachon`,
          `${ID_CATEGORIE_FAMILLE}:Mamie Jeanne/Tata Odile`,
        ],
        `graine ${graine}`,
      );
    });
  });

  it('mêle les paires de la famille à celles des autres catégories cochées', () => {
    const [premiereCategorie] = DONNEES.categories;
    const donnees = donneesAvecFamille(DONNEES, [MAMIE]);
    const reglages = configuration({ categories: [ID_CATEGORIE_FAMILLE, premiereCategorie.id] });
    const categoriesTirees = new Set<string>();

    pourChaqueGraine((alea) => {
      categoriesTirees.add(demarrerSession(reglages, donnees, [], alea).partie.paire.idCategorie);
    });

    assert.deepEqual(
      [...categoriesTirees].sort(),
      [ID_CATEGORIE_FAMILLE, premiereCategorie.id].sort(),
    );
  });
});

describe('mots de la famille : partie en cours et partie suivante', () => {
  const reglages = configuration({ categories: [ID_CATEGORIE_FAMILLE] });

  it('recharge une partie en cours même si sa paire a été retirée depuis', () => {
    const session = demarrerSession(
      reglages,
      donneesAvecFamille(DONNEES, [MAMIE]),
      [],
      mulberry32(1),
    );

    const relue: unknown = copieProfonde(session);

    assert.equal(estSessionIntrus(relue), true);
    assert.deepEqual(relue, session);
    const mots = session.partie.joueurs.map((joueur) => joueur.mot);
    assert.ok(mots.every((mot) => mot !== null && MAMIE.includes(mot)));
  });

  it('rejoue avec les paires de la famille du moment', () => {
    const finie = terminer(
      demarrerSession(reglages, donneesAvecFamille(DONNEES, [MAMIE]), [], mulberry32(1)),
    );

    const suivante = rejouerAvecFamille(finie, DONNEES, [MAMIE, VACANCES], mulberry32(2));

    assert.equal(suivante.partie.paire.identifiant, `${ID_CATEGORIE_FAMILLE}:La Baule/Arcachon`);
    assert.deepEqual(suivante.configuration.categories, [ID_CATEGORIE_FAMILLE]);
  });

  it('rejoue sans la catégorie de la famille quand toutes ses paires ont été retirées', () => {
    const [premiereCategorie] = DONNEES.categories;
    const finie = terminer(
      demarrerSession(
        configuration({ categories: [ID_CATEGORIE_FAMILLE, premiereCategorie.id] }),
        donneesAvecFamille(DONNEES, [MAMIE]),
        [],
        mulberry32(1),
      ),
    );

    const suivante = rejouerAvecFamille(finie, DONNEES, [], mulberry32(2));

    assert.deepEqual(suivante.configuration.categories, [premiereCategorie.id]);
    assert.equal(suivante.partie.paire.idCategorie, premiereCategorie.id);
  });

  it('rejoue avec toutes les catégories du jeu quand il ne restait que les mots de la famille, retirés depuis', () => {
    const finie = terminer(
      demarrerSession(reglages, donneesAvecFamille(DONNEES, [MAMIE]), [], mulberry32(1)),
    );

    const suivante = rejouerAvecFamille(finie, DONNEES, [], mulberry32(2));

    assert.deepEqual(
      suivante.configuration.categories,
      DONNEES.categories.filter((c) => c.paires.length > 0).map((c) => c.id),
    );
  });
});

describe('fusionnerMotsFamille', () => {
  const SAPIN: Paire = ['Sapin', 'Guirlande'];
  const MAMIE: Paire = ['Mamie Jeanne', 'Tata Odile'];
  const PLAGE: Paire = ['La Baule', 'Arcachon'];

  it('ajoute les paires apportées après celles du téléphone', () => {
    assert.deepEqual(fusionnerMotsFamille([SAPIN], [MAMIE, PLAGE]), {
      paires: [SAPIN, MAMIE, PLAGE],
      ajoutees: 2,
      deja: 0,
      enTrop: 0,
      maximum: MAXIMUM_PAIRES_FAMILLE,
    });
  });

  it('ne crée aucun doublon, même inversé, accentué autrement ou d’une autre casse', () => {
    const resultat = fusionnerMotsFamille(
      [SAPIN, MAMIE],
      [['guirlande', 'SAPIN'], ['Mamie Jeanne', 'Tata Odile'], PLAGE],
    );

    assert.deepEqual(resultat, {
      paires: [SAPIN, MAMIE, PLAGE],
      ajoutees: 1,
      deja: 2,
      enTrop: 0,
      maximum: MAXIMUM_PAIRES_FAMILLE,
    });
  });

  it('s’arrête au maximum de paires et compte celles qui ne tiennent plus', () => {
    const existantes: Paire[] = Array.from({ length: MAXIMUM_PAIRES_FAMILLE - 1 }, (_, i) => [
      `Mot ${i}`,
      `Autre ${i}`,
    ]);

    const resultat = fusionnerMotsFamille(existantes, [MAMIE, PLAGE, SAPIN]);

    assert.equal(resultat.paires.length, MAXIMUM_PAIRES_FAMILLE);
    assert.deepEqual(resultat.paires.at(-1), MAMIE);
    assert.equal(resultat.ajoutees, 1);
    assert.equal(resultat.enTrop, 2);
  });

  it('ne modifie pas les listes reçues', () => {
    const existantes: Paire[] = [SAPIN];
    const apportees: Paire[] = [MAMIE];

    fusionnerMotsFamille(existantes, apportees);

    assert.deepEqual(existantes, [SAPIN]);
    assert.deepEqual(apportees, [MAMIE]);
  });
});

describe('mots de la famille emportés sur un autre téléphone', () => {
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

  /** Un texte bien formé, avec des mots que le téléphone d'origine n'aurait pas dû laisser passer. */
  function texteAvecMots(m: unknown): string {
    return encoderReglages({ ...REGLAGES, motsFamille: m as Reglages['motsFamille'] });
  }

  function refuse(texte: string): string {
    const resultat = decoderReglages(texte, lirePairesFamille);
    assert.equal(resultat.ok, false, 'le texte aurait dû être refusé');
    return resultat.ok ? '' : resultat.erreur;
  }

  it('retrouve les paires apportées, remises en forme', () => {
    const resultat = decoderReglages(
      texteAvecMots([
        ['  Mamie   Jeanne', 'Tata Odile '],
        ['Bûche de Noël', 'Pain d’épices'],
      ]),
      lirePairesFamille,
    );

    assert.ok(resultat.ok);
    assert.deepEqual(resultat.reglages.motsFamille, [
      ['Mamie Jeanne', 'Tata Odile'],
      ['Bûche de Noël', 'Pain d’épices'],
    ]);
  });

  it('refuse des mots de la famille qui ne respectent pas les règles des paires', () => {
    const tropDePaires = Array.from({ length: MAXIMUM_PAIRES_FAMILLE + 1 }, (_, i) => [
      `Mot ${i}`,
      `Autre ${i}`,
    ]);
    for (const m of [
      [['Sapin', 'sapin']],
      [['Sapin', '']],
      [
        ['Sapin', 'Guirlande'],
        ['Guirlande', 'Sapin'],
      ],
      [['Un mot de quatre mots', 'Sapin']],
      [['Sapin']],
      [['Sapin', 'Guirlande', 'Étoile']],
      tropDePaires,
      'Sapin',
    ]) {
      assert.equal(refuse(texteAvecMots(m)), 'TEXTE_ABIME', JSON.stringify(m));
    }
  });
});
