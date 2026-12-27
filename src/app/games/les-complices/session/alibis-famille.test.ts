import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { decoderReglages, encoderReglages, type Reglages } from '../../../core/transfert/transfert';
import { configuration, GRAINES, pourChaqueGraine } from '../domaine/aides-test';
import {
  ajouterAlibiFamille,
  alibiEnDouble,
  alibisAJouer,
  alibisFamilleEnregistres,
  ErreurAlibisFamille,
  fusionnerAlibisFamille,
  lireAlibisFamille,
  LONGUEUR_MAXIMALE_ALIBI_FAMILLE,
  MAXIMUM_ALIBIS_FAMILLE,
  retirerAlibiFamille,
  verifierAlibiFamille,
} from './alibis-famille';
import { jouerJusquALaFin, LISTES, NEUF } from './aides-test';
import { CLE_ALIBIS_FAMILLE_COMPLICES } from './cles';
import { ALIBIS } from './donnees';
import { demarrerSession, rejouer } from './session';
import { estSessionComplices } from './validation';

const MAMIE = 'chez mamie Jeanne';
const KEVIN = 'au mariage de Kevin';
const LIEUX_DU_JEU = ['au casino', 'à l’opéra'];

const alibisNumerotes = (nombre: number): string[] =>
  Array.from({ length: nombre }, (_, index) => `dans la maison numéro ${index + 1}`);

describe('vérifier un alibi de la famille', () => {
  it('accepte un alibi nouveau', () => {
    assert.equal(verifierAlibiFamille([MAMIE], KEVIN, LIEUX_DU_JEU), null);
  });

  it('refuse un alibi vide ou fait d’espaces', () => {
    assert.equal(verifierAlibiFamille([], '', LIEUX_DU_JEU), 'ALIBI_VIDE');
    assert.equal(verifierAlibiFamille([], '   \t ', LIEUX_DU_JEU), 'ALIBI_VIDE');
  });

  it(`accepte ${LONGUEUR_MAXIMALE_ALIBI_FAMILLE} caractères, pas un de plus, espaces en trop retirés`, () => {
    const juste = 'a'.repeat(LONGUEUR_MAXIMALE_ALIBI_FAMILLE);
    assert.equal(LONGUEUR_MAXIMALE_ALIBI_FAMILLE, 40);
    assert.equal(verifierAlibiFamille([], juste, LIEUX_DU_JEU), null);
    assert.equal(verifierAlibiFamille([], `  ${juste}  `, LIEUX_DU_JEU), null);
    assert.equal(verifierAlibiFamille([], `${juste}b`, LIEUX_DU_JEU), 'ALIBI_TROP_LONG');
  });

  it('refuse un doublon, sans casse, accents, espaces ni différence d’apostrophe', () => {
    assert.equal(verifierAlibiFamille([MAMIE], 'CHEZ  mamie jeanne', []), 'ALIBI_EN_DOUBLE');
    assert.equal(verifierAlibiFamille(['chez Mémé'], ' chez meme ', []), 'ALIBI_EN_DOUBLE');
    assert.equal(
      verifierAlibiFamille(['à l’atelier de Paul'], "à l'atelier de paul", []),
      'ALIBI_EN_DOUBLE',
    );
    assert.equal(alibiEnDouble([KEVIN, MAMIE], ' chez Mamie jeanne '), MAMIE);
    assert.equal(alibiEnDouble([KEVIN], MAMIE), null);
  });

  it('refuse un alibi que le jeu a déjà, écrit autrement', () => {
    assert.equal(verifierAlibiFamille([], 'Au Casino', LIEUX_DU_JEU), 'ALIBI_DU_JEU');
    assert.equal(verifierAlibiFamille([], "a l'opera", LIEUX_DU_JEU), 'ALIBI_DU_JEU');
  });

  it('compare par défaut aux alibis du jeu', () => {
    assert.equal(verifierAlibiFamille([], ALIBIS[0].toUpperCase()), 'ALIBI_DU_JEU');
    assert.equal(verifierAlibiFamille([], MAMIE), null);
  });

  it(`refuse un alibi de plus quand la liste en a ${MAXIMUM_ALIBIS_FAMILLE}`, () => {
    assert.equal(MAXIMUM_ALIBIS_FAMILLE, 50);
    assert.equal(verifierAlibiFamille(alibisNumerotes(49), MAMIE, LIEUX_DU_JEU), null);
    assert.equal(verifierAlibiFamille(alibisNumerotes(50), MAMIE, LIEUX_DU_JEU), 'TROP_D_ALIBIS');
  });
});

describe('ajouter et retirer un alibi de la famille', () => {
  it('ajoute l’alibi nettoyé à la fin de la liste, sans toucher à l’ancienne', () => {
    const avant = [MAMIE];
    const apres = ajouterAlibiFamille(avant, '  au mariage   de Kevin ', LIEUX_DU_JEU);

    assert.deepEqual(apres, [MAMIE, KEVIN]);
    assert.deepEqual(avant, [MAMIE]);
  });

  it('refuse un alibi qui ne respecte pas les règles, avec son code', () => {
    assert.throws(
      () => ajouterAlibiFamille([MAMIE], MAMIE.toUpperCase(), LIEUX_DU_JEU),
      (erreur: unknown) =>
        erreur instanceof ErreurAlibisFamille && erreur.code === 'ALIBI_EN_DOUBLE',
    );
    assert.throws(
      () => ajouterAlibiFamille([], 'au casino', LIEUX_DU_JEU),
      (erreur: unknown) => erreur instanceof ErreurAlibisFamille && erreur.code === 'ALIBI_DU_JEU',
    );
    assert.throws(
      () => ajouterAlibiFamille(alibisNumerotes(MAXIMUM_ALIBIS_FAMILLE), MAMIE, LIEUX_DU_JEU),
      (erreur: unknown) => erreur instanceof ErreurAlibisFamille && erreur.code === 'TROP_D_ALIBIS',
    );
  });

  it('retire l’alibi à la position donnée', () => {
    assert.deepEqual(retirerAlibiFamille([MAMIE, KEVIN], 0), [KEVIN]);
    assert.deepEqual(retirerAlibiFamille([MAMIE, KEVIN], 5), [MAMIE, KEVIN]);
  });
});

describe('relire les alibis de la famille enregistrés', () => {
  it('relit une liste valide', () => {
    assert.deepEqual(lireAlibisFamille([MAMIE, KEVIN], LIEUX_DU_JEU), [MAMIE, KEVIN]);
  });

  it('donne une liste vide pour une valeur absente ou abîmée', () => {
    for (const valeur of [null, undefined, 'cassé', 42, { alibi: MAMIE }]) {
      assert.deepEqual(lireAlibisFamille(valeur, LIEUX_DU_JEU), [], String(valeur));
    }
  });

  it('oublie les entrées qui ne respectent pas les règles, et garde les autres', () => {
    assert.deepEqual(
      lireAlibisFamille(
        [MAMIE, 3, '', 'x'.repeat(41), MAMIE.toUpperCase(), 'au CASINO', '  ' + KEVIN],
        LIEUX_DU_JEU,
      ),
      [MAMIE, KEVIN],
    );
  });

  it(`ne garde que les ${MAXIMUM_ALIBIS_FAMILLE} premiers alibis`, () => {
    assert.deepEqual(lireAlibisFamille(alibisNumerotes(60), []), alibisNumerotes(50));
  });

  it('lit la liste gardée sur l’appareil, vide sur un appareil neuf ou abîmé', () => {
    const stockage = creerStockageEnMemoire();
    assert.deepEqual(alibisFamilleEnregistres(stockage), []);

    stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, [MAMIE, ALIBIS[0], KEVIN]);
    assert.deepEqual(alibisFamilleEnregistres(stockage), [MAMIE, KEVIN]);

    stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, { alibis: [MAMIE] });
    assert.deepEqual(alibisFamilleEnregistres(stockage), []);
  });
});

describe('les alibis à tirer', () => {
  it('sont ceux du jeu tant que l’option n’est pas cochée', () => {
    for (const avecAlibisFamille of [undefined, false]) {
      assert.deepEqual(
        alibisAJouer(configuration({ avecAlibisFamille }), [MAMIE, KEVIN], LIEUX_DU_JEU),
        LIEUX_DU_JEU,
      );
    }
  });

  it('réunissent ceux du jeu et ceux de la famille, option cochée', () => {
    assert.deepEqual(
      alibisAJouer(configuration({ avecAlibisFamille: true }), [MAMIE, KEVIN], LIEUX_DU_JEU),
      [...LIEUX_DU_JEU, MAMIE, KEVIN],
    );
  });

  it('se limitent à ceux du jeu quand la liste de la famille est vide', () => {
    assert.deepEqual(
      alibisAJouer(configuration({ avecAlibisFamille: true }), [], LIEUX_DU_JEU),
      LIEUX_DU_JEU,
    );
  });

  it('prennent par défaut les alibis du jeu', () => {
    assert.deepEqual(alibisAJouer(configuration({ avecAlibisFamille: true }), [MAMIE]), [
      ...ALIBIS,
      MAMIE,
    ]);
  });
});

describe('une partie avec les alibis de la famille', () => {
  const FAMILLE = ['chez mamie Jeanne', 'au mariage de Kevin', 'dans la 4L de tonton Gérard'];

  it('donne toujours le même alibi aux deux complices et un alibi à lui à chaque innocent', () => {
    const dix = configuration({ prenoms: alibisNumerotes(10), avecAlibisFamille: true });
    const listes = { ...LISTES, alibis: alibisAJouer(dix, FAMILLE, LISTES.alibis) };
    pourChaqueGraine((alea, graine) => {
      const { complices, alibis } = demarrerSession(dix, listes, NEUF, alea);
      const [un, deux] = complices;
      assert.equal(alibis[un], alibis[deux], String(graine));
      const innocents = alibis.filter((_, joueur) => !complices.includes(joueur));
      assert.equal(new Set([alibis[un], ...innocents]).size, 9, String(graine));
      assert.ok(
        alibis.every((alibi) => listes.alibis.includes(alibi)),
        String(graine),
      );
    });
  });

  it('tire les alibis de la famille comme les autres, sans les réserver aux complices', () => {
    const cinq = configuration({ avecAlibisFamille: true });
    const listes = { ...LISTES, alibis: alibisAJouer(cinq, FAMILLE, LISTES.alibis) };
    // Trois alibis de la famille sur neuf : l'alibi des complices en est un une fois sur trois.
    const attendu = FAMILLE.length / listes.alibis.length;
    let pourLesComplices = 0;
    let pourLesInnocents = 0;
    pourChaqueGraine((alea) => {
      const { complices, alibis } = demarrerSession(cinq, listes, NEUF, alea);
      if (FAMILLE.includes(alibis[complices[0]])) {
        pourLesComplices++;
      }
      pourLesInnocents += alibis.filter(
        (alibi, joueur) => !complices.includes(joueur) && FAMILLE.includes(alibi),
      ).length;
    });
    const parties = GRAINES.length;
    assert.ok(Math.abs(pourLesComplices / parties - attendu) < 0.1, String(pourLesComplices));
    assert.ok(Math.abs(pourLesInnocents / (3 * parties) - attendu) < 0.1, String(pourLesInnocents));
  });

  it('ne tire aucun alibi de la famille sans l’option', () => {
    const cinq = configuration();
    const listes = { ...LISTES, alibis: alibisAJouer(cinq, FAMILLE, LISTES.alibis) };
    pourChaqueGraine((alea) => {
      const { alibis } = demarrerSession(cinq, listes, NEUF, alea);
      assert.ok(alibis.every((alibi) => !FAMILLE.includes(alibi)));
    });
  });

  it('retient l’option dans la partie, pour « Rejouer »', () => {
    const session = demarrerSession(
      configuration({ avecAlibisFamille: true }),
      LISTES,
      NEUF,
      () => 0.3,
    );
    assert.equal(session.configuration.avecAlibisFamille, true);
  });
});

describe('reprendre une partie après un changement des alibis de la famille', () => {
  const avecFamille = configuration({ avecAlibisFamille: true });

  /** Une partie dont chaque carte porte un alibi de la famille. */
  function partieDeLaFamille(): ReturnType<typeof demarrerSession> {
    const famille = ['chez mamie Jeanne', 'au mariage de Kevin', 'chez tonton Gérard', 'au gîte'];
    return demarrerSession(avecFamille, { ...LISTES, alibis: famille }, NEUF, () => 0.3);
  }

  it('se relit même si un alibi de la partie a été retiré entre-temps', () => {
    const relue: unknown = JSON.parse(JSON.stringify(partieDeLaFamille()));

    assert.equal(estSessionComplices(relue), true);
  });

  it('se rejoue avec les seuls alibis du jeu quand la liste de la famille est vide', () => {
    const fin = jouerJusquALaFin(partieDeLaFamille());

    pourChaqueGraine((alea) => {
      const nouvelle = rejouer(
        fin,
        { ...LISTES, alibis: alibisAJouer(fin.configuration, [], LISTES.alibis) },
        NEUF,
        alea,
      );
      assert.ok(nouvelle.alibis.every((alibi) => LISTES.alibis.includes(alibi)));
      assert.equal(nouvelle.configuration.avecAlibisFamille, true);
    });
  });
});

describe('fusionner des alibis venus d’un autre téléphone', () => {
  const KARAOKE = 'au karaoké de la Baule';

  it('ajoute les alibis apportés après ceux du téléphone', () => {
    assert.deepEqual(fusionnerAlibisFamille([MAMIE], [KEVIN, KARAOKE]), {
      alibis: [MAMIE, KEVIN, KARAOKE],
      ajoutes: 2,
      deja: 0,
      enTrop: 0,
      maximum: MAXIMUM_ALIBIS_FAMILLE,
    });
  });

  it('ne crée aucun doublon, même écrit avec une autre casse, d’autres accents ou apostrophes', () => {
    const resultat = fusionnerAlibisFamille(
      [MAMIE, 'à l’hôtel de l’Écluse'],
      ['CHEZ MAMIE JEANNE', "a l'hotel de l'ecluse", KARAOKE],
    );

    assert.deepEqual(resultat.alibis, [MAMIE, 'à l’hôtel de l’Écluse', KARAOKE]);
    assert.equal(resultat.ajoutes, 1);
    assert.equal(resultat.deja, 2);
    assert.equal(resultat.enTrop, 0);
  });

  it('compte comme déjà là un alibi apporté deux fois', () => {
    const resultat = fusionnerAlibisFamille([], [KEVIN, KEVIN.toUpperCase()]);

    assert.deepEqual(resultat.alibis, [KEVIN]);
    assert.equal(resultat.ajoutes, 1);
    assert.equal(resultat.deja, 1);
  });

  it(`s’arrête à ${MAXIMUM_ALIBIS_FAMILLE} alibis et compte ceux qui n’ont pas trouvé de place`, () => {
    const presents = alibisNumerotes(MAXIMUM_ALIBIS_FAMILLE - 1);

    const resultat = fusionnerAlibisFamille(presents, [MAMIE, presents[0], KEVIN, KARAOKE]);

    assert.equal(resultat.alibis.length, MAXIMUM_ALIBIS_FAMILLE);
    assert.equal(resultat.alibis.at(-1), MAMIE);
    assert.equal(resultat.ajoutes, 1);
    assert.equal(resultat.deja, 1);
    assert.equal(resultat.enTrop, 2);
  });

  it('ne change pas la liste du téléphone', () => {
    const presents = [MAMIE];

    fusionnerAlibisFamille(presents, [KEVIN]);

    assert.deepEqual(presents, [MAMIE]);
  });

  it('ne change rien quand rien n’est apporté', () => {
    assert.deepEqual(fusionnerAlibisFamille([MAMIE], []), {
      alibis: [MAMIE],
      ajoutes: 0,
      deja: 0,
      enTrop: 0,
      maximum: MAXIMUM_ALIBIS_FAMILLE,
    });
  });
});

describe('alibis de la famille emportés sur un autre téléphone', () => {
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

  /** Ces textes n'emportent ni mot ni thème : seuls les alibis passent par les règles du jeu. */
  const lecteurs = {
    mots: (): [string, string][] => [],
    themes: (): string[] => [],
    alibis: (valeur: unknown) => lireAlibisFamille(valeur),
  };

  /** Un texte bien formé, avec des alibis que le téléphone d'origine n'aurait pas dû laisser passer. */
  function texteAvecAlibis(a: unknown): string {
    return encoderReglages({ ...REGLAGES, alibisFamille: a as string[] });
  }

  it('retrouve les alibis apportés, remis en forme', () => {
    const resultat = decoderReglages(texteAvecAlibis(['  chez   mamie Jeanne ', KEVIN]), lecteurs);

    assert.ok(resultat.ok);
    assert.deepEqual(resultat.reglages.alibisFamille, [MAMIE, KEVIN]);
  });

  it('se reprend sans alibis avec un texte copié avant eux', () => {
    const resultat = decoderReglages(encoderReglages(REGLAGES), lecteurs);

    assert.ok(resultat.ok);
    assert.equal('alibisFamille' in resultat.reglages, false);
  });

  it('refuse le texte entier pour un seul alibi qui ne respecte pas les règles', () => {
    for (const a of [
      [MAMIE, MAMIE.toUpperCase()],
      [MAMIE, '  '],
      ['x'.repeat(LONGUEUR_MAXIMALE_ALIBI_FAMILLE + 1)],
      [MAMIE, ALIBIS[0]],
      alibisNumerotes(MAXIMUM_ALIBIS_FAMILLE + 1),
      [MAMIE, 42],
      MAMIE,
    ]) {
      const resultat = decoderReglages(texteAvecAlibis(a), lecteurs);
      assert.deepEqual(resultat, { ok: false, erreur: 'TEXTE_ABIME' }, JSON.stringify(a));
    }
  });
});
