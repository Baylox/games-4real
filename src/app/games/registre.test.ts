import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './la-bombe/domaine/configuration';
import {
  JOUEURS_MAXIMUM as MAXIMUM_COMPLICES,
  JOUEURS_MINIMUM as MINIMUM_COMPLICES,
} from './les-complices/domaine/configuration';
import { CLE_SESSION_COMPLICES } from './les-complices/session/cles';
import { creerStockageEnMemoire } from '../core/stockage/stockage';
import { CLE_REGLAGES_BOMBE, CLE_SESSION_BOMBE } from './la-bombe/session/cles';
import { FAMILLES_BOMBE } from './la-bombe/session/donnees';
import {
  JOUEURS_MAXIMUM as MAXIMUM_PENDULE,
  JOUEURS_MINIMUM as MINIMUM_PENDULE,
} from './la-pendule/domaine/configuration';
import { CLE_REGLAGES_PENDULE, CLE_SESSION_PENDULE } from './la-pendule/session/cles';
import {
  JOUEURS_MAXIMUM as MAXIMUM_PAIRE,
  JOUEURS_MINIMUM as MINIMUM_PAIRE,
} from './echec-et-paire/domaine/configuration';
import { CLE_REGLAGES_PAIRE, CLE_SESSION_PAIRE } from './echec-et-paire/session/cles';
import {
  JOUEURS_MAXIMUM as MAXIMUM_ECHECS_AU_DE,
  JOUEURS_MINIMUM as MINIMUM_ECHECS_AU_DE,
} from './echecs-au-de/domaine/configuration';
import { CLE_REGLAGES_ECHECS_AU_DE, CLE_SESSION_ECHECS_AU_DE } from './echecs-au-de/session/cles';
import {
  JOUEURS_MAXIMUM as MAXIMUM_NUIT,
  JOUEURS_MINIMUM as MINIMUM_NUIT,
} from './ne-quittez-pas/domaine/configuration';
import { CLE_SESSION_NUIT } from './ne-quittez-pas/session/cles';
import { CLE_REGLAGES_FILOUS, CLE_SESSION_FILOUS } from './les-filous/session/cles';
import {
  JOUEURS_MAXIMUM as MAXIMUM_FAUSSAIRES,
  JOUEURS_MINIMUM as MINIMUM_FAUSSAIRES,
} from './les-faussaires/domaine/configuration';
import { CLE_REGLAGES_FAUSSAIRES, CLE_SESSION_FAUSSAIRES } from './les-faussaires/session/cles';
import {
  JOUEURS_MAXIMUM as MAXIMUM_TAUPE,
  JOUEURS_MINIMUM as MINIMUM_TAUPE,
} from './la-taupe/domaine/configuration';
import { CLE_REGLAGES_TAUPE, CLE_SESSION_TAUPE } from './la-taupe/session/cles';
import { JEUX, JEUX_DISPONIBLES, TITRES_DES_JEUX } from './registre';

describe('registre des jeux', () => {
  it('donne à chaque jeu un identifiant unique, qui sert de route', () => {
    const ids = JEUX.map((jeu) => jeu.id);

    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) {
      assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, id);
    }
  });

  it('dit en une ou deux phrases courtes ce qu’on fait et ce qu’on cherche', () => {
    assert.deepEqual(
      JEUX.map(({ id, accroche }) => [id, accroche]),
      [
        [
          'intrus',
          'Tout le monde a le même mot, sauf l’intrus. Donnez un indice chacun, puis votez pour le démasquer.',
        ],
        [
          'la-bombe',
          'Dis un mot sur le thème et passe vite le téléphone, avant que la bombe explose.',
        ],
        [
          'les-faussaires',
          'Des télégrammes disent qui est honnête, mais certains sont faux. Trouvez les faussaires qui les truquent.',
        ],
        [
          'les-complices',
          'Deux complices ont le même alibi et cherchent à se reconnaître. Les autres mentent pour les tromper.',
        ],
        [
          'les-filous',
          'Un jeu de cartes où chacun a un contrat secret. Remplis le tien sans que les autres le devinent.',
        ],
        [
          'ne-quittez-pas',
          'Des voleurs se cachent parmi vous. Décrochez pour obtenir des indices, et trouvez qui vole.',
        ],
        [
          'la-taupe',
          'Des échecs à deux contre deux. L’un des quatre veut faire perdre son camp\u00a0: trouvez la taupe.',
        ],
        [
          'echec-et-paire',
          'Une partie d’échecs où chacun a une paire de pièces secrète. Prends celle de l’autre, ou fais mat.',
        ],
        [
          'echecs-au-de',
          'Aux échecs, le dé choisit quelle sorte de pièce tu joues. Prends le roi adverse pour gagner.',
        ],
        [
          'la-pendule',
          'Une partie d’échecs, avec le téléphone pour pendule. Gagne avant que ton temps tombe à zéro.',
        ],
      ],
    );
    for (const { accroche } of JEUX) {
      assert.ok(accroche.split(/(?<=[.?!])\s+/).length <= 2, accroche);
      assert.ok(accroche.length <= 105, accroche);
    }
  });

  it('propose L’intrus, La bombe, Les faussaires, Les complices, Les filous, Ne quittez pas, puis les quatre jeux d’échecs, dans cet ordre', () => {
    assert.deepEqual(
      JEUX_DISPONIBLES.map((jeu) => jeu.titre),
      [
        'L’intrus',
        'La bombe',
        'Les faussaires',
        'Les complices',
        'Les filous',
        'Ne quittez pas',
        'La taupe',
        'Échec et paire',
        'Échecs au dé',
        'La pendule d’échecs',
      ],
    );
  });

  it('range chaque jeu dans sa famille, pour les groupes de l’accueil', () => {
    assert.deepEqual(Object.fromEntries(JEUX.map((jeu) => [jeu.id, jeu.famille])), {
      intrus: 'menteurs',
      'la-bombe': 'vite',
      'les-faussaires': 'menteurs',
      'les-complices': 'menteurs',
      'les-filous': 'cartes',
      'ne-quittez-pas': 'menteurs',
      'la-taupe': 'echiquier',
      'echec-et-paire': 'echiquier',
      'echecs-au-de': 'echiquier',
      'la-pendule': 'echiquier',
    });
  });

  it('signale les jeux où seuls deux joueurs s’affrontent', () => {
    assert.deepEqual(
      JEUX.filter((jeu) => jeu.enDuel).map((jeu) => jeu.id),
      ['echec-et-paire', 'echecs-au-de', 'la-pendule'],
    );
  });

  it('ne propose plus De 1 à 10, retiré : ni parmi les jeux, ni parmi les jeux à venir', () => {
    assert.equal(
      JEUX.some((jeu) => jeu.id === 'de-1-a-10' || jeu.titre === 'De 1 à 10'),
      false,
    );
  });

  it('ne propose plus La guirlande, Le chrono à l’aveugle, Le complice ni Le grain de sable, retirés, mais garde leur nom pour les soirées passées', () => {
    const retires = [
      ['la-guirlande', 'La guirlande'],
      ['le-chrono', 'Le chrono à l’aveugle'],
      ['le-complice', 'Le complice'],
      ['le-grain-de-sable', 'Le grain de sable'],
    ] as const;

    for (const [id, titre] of retires) {
      assert.equal(
        JEUX.some((jeu) => jeu.id === id),
        false,
        id,
      );
      assert.equal(TITRES_DES_JEUX.get(id), titre);
    }
  });

  it('donne aussi le nom de chaque jeu proposé', () => {
    for (const jeu of JEUX) {
      assert.equal(TITRES_DES_JEUX.get(jeu.id), jeu.titre);
    }
  });

  it('n’annonce plus aucun jeu à venir : Longueur d’onde est écarté', () => {
    assert.deepEqual(
      JEUX.filter((jeu) => !jeu.disponible).map((jeu) => jeu.titre),
      [],
    );
  });

  it('sait lancer chaque jeu à partir des réglages retenus, quand les joueurs présents le permettent', async () => {
    for (const jeu of JEUX_DISPONIBLES) {
      const configurationRetenue = await jeu.chargerConfigurationRetenue();
      const presents = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaston'];
      const assez = presents.slice(0, jeu.joueursMin);
      const tropPeu = presents.slice(0, jeu.joueursMin - 1);

      assert.deepEqual(
        configurationRetenue(creerStockageEnMemoire(), assez)?.prenoms,
        assez,
        jeu.id,
      );
      assert.equal(configurationRetenue(creerStockageEnMemoire(), tropPeu), null, jeu.id);
    }
  });

  it('garde chaque partie en cours sous sa propre clé', () => {
    const cles = JEUX_DISPONIBLES.map((jeu) => jeu.cleSession);

    assert.equal(new Set(cles).size, cles.length);
  });

  describe('La bombe', () => {
    const bombe = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'la-bombe');

    it('est disponible, avec sa route chargée à la demande', () => {
      assert.ok(bombe !== undefined);
      assert.equal(typeof bombe.routes, 'function');
    });

    it('annonce le nombre de joueurs que le jeu accepte vraiment', () => {
      assert.equal(bombe?.joueursMin, JOUEURS_MINIMUM);
      assert.equal(bombe?.joueursMax, JOUEURS_MAXIMUM);
    });

    it('retrouve sa partie en cours sous la clé de sa session', () => {
      assert.equal(bombe?.cleSession, CLE_SESSION_BOMBE);
    });

    it('relance une partie avec le nombre de manches et la mèche retenus', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3, meche: 'courte' });

      assert.deepEqual(
        (await bombe?.chargerConfigurationRetenue())?.(stockage, ['Alice', 'Bruno', 'Chloé']),
        {
          prenoms: ['Alice', 'Bruno', 'Chloé'],
          manches: 3,
          meche: 'courte',
          derniereMancheExplosive: false,
          demiTour: false,
          familles: FAMILLES_BOMBE.map((famille) => famille.id),
        },
      );
    });

    it('propose de reprendre une partie arrêtée en chemin, pas une partie finie', () => {
      assert.equal(bombe?.partieAReprendre({ etape: { phase: 'meche' } }), true);
      assert.equal(bombe?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(bombe?.partieAReprendre(null), false);
    });
  });

  describe('Les filous', () => {
    const filous = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'les-filous');

    it('se joue en petit comité, de 3 à 5', () => {
      assert.equal(typeof filous?.routes, 'function');
      assert.deepEqual([filous?.joueursMin, filous?.joueursMax], [3, 5]);
      assert.equal(
        filous?.accroche,
        'Un jeu de cartes où chacun a un contrat secret. Remplis le tien sans que les autres le devinent.',
      );
    });

    it('se reprend et se rejoue avec ses réglages', async () => {
      assert.equal(filous?.cleSession, CLE_SESSION_FILOUS);
      assert.equal(filous?.partieAReprendre({ version: 2, etape: { phase: 'plis' } }), true);
      assert.equal(filous?.partieAReprendre({ version: 2, etape: { phase: 'fin' } }), false);
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_FILOUS, { objectif: 10 });
      const presents = ['Alice', 'Bruno', 'Chloé'];
      assert.deepEqual((await filous?.chargerConfigurationRetenue())?.(stockage, presents), {
        prenoms: presents,
        objectif: 10,
      });
    });
  });

  describe('Les faussaires', () => {
    const faussaires = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'les-faussaires');

    it('est disponible, avec sa route chargée à la demande et son accroche', () => {
      assert.ok(faussaires !== undefined);
      assert.equal(typeof faussaires.routes, 'function');
      assert.equal(
        faussaires.accroche,
        'Des télégrammes disent qui est honnête, mais certains sont faux. Trouvez les faussaires qui les truquent.',
      );
    });

    it('annonce le nombre de joueurs que le jeu accepte vraiment', () => {
      assert.equal(faussaires?.joueursMin, MINIMUM_FAUSSAIRES);
      assert.equal(faussaires?.joueursMax, MAXIMUM_FAUSSAIRES);
    });

    it('retrouve sa partie en cours sous la clé de sa session', () => {
      assert.equal(faussaires?.cleSession, CLE_SESSION_FAUSSAIRES);
    });

    it('relance une partie avec la durée du débat retenue', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_FAUSSAIRES, { discussion: 5 });
      const presents = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid'];

      assert.deepEqual((await faussaires?.chargerConfigurationRetenue())?.(stockage, presents), {
        prenoms: presents,
        discussion: 5,
      });
    });

    it('propose de reprendre une partie arrêtée en chemin, pas une partie finie', () => {
      assert.equal(faussaires?.partieAReprendre({ etape: { phase: 'nuit' } }), true);
      assert.equal(faussaires?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(faussaires?.partieAReprendre(null), false);
    });
  });

  describe('Les complices', () => {
    const complices = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'les-complices');

    it('est disponible, avec sa route chargée à la demande et son accroche', () => {
      assert.ok(complices !== undefined);
      assert.equal(typeof complices.routes, 'function');
      assert.equal(
        complices.accroche,
        'Deux complices ont le même alibi et cherchent à se reconnaître. Les autres mentent pour les tromper.',
      );
    });

    it('annonce le nombre de joueurs que le jeu accepte vraiment', () => {
      assert.equal(complices?.joueursMin, MINIMUM_COMPLICES);
      assert.equal(complices?.joueursMax, MAXIMUM_COMPLICES);
    });

    it('retrouve sa partie en cours sous la clé de sa session, sauf si elle est finie', () => {
      assert.equal(complices?.cleSession, CLE_SESSION_COMPLICES);
      assert.equal(complices?.partieAReprendre({ etape: { phase: 'vote' } }), true);
      assert.equal(complices?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(complices?.partieAReprendre(null), false);
    });
  });

  describe('Ne quittez pas', () => {
    const nuit = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'ne-quittez-pas');

    it('est disponible, avec sa route chargée à la demande et son accroche', () => {
      assert.ok(nuit !== undefined);
      assert.equal(typeof nuit.routes, 'function');
      assert.equal(
        nuit.accroche,
        'Des voleurs se cachent parmi vous. Décrochez pour obtenir des indices, et trouvez qui vole.',
      );
    });

    it('annonce le nombre de joueurs que le jeu accepte vraiment', () => {
      assert.equal(nuit?.joueursMin, MINIMUM_NUIT);
      assert.equal(nuit?.joueursMax, MAXIMUM_NUIT);
    });

    it('retrouve sa partie en cours sous la clé de sa session, sauf si elle est finie', () => {
      assert.equal(nuit?.cleSession, CLE_SESSION_NUIT);
      assert.equal(nuit?.partieAReprendre({ etape: { phase: 'vote' } }), true);
      assert.equal(nuit?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(nuit?.partieAReprendre(null), false);
    });
  });

  describe('La pendule d’échecs', () => {
    const pendule = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'la-pendule');

    it('est disponible, avec sa route chargée à la demande et son accroche', () => {
      assert.ok(pendule !== undefined);
      assert.equal(typeof pendule.routes, 'function');
      assert.equal(
        pendule.accroche,
        'Une partie d’échecs, avec le téléphone pour pendule. Gagne avant que ton temps tombe à zéro.',
      );
    });

    it('se lance de 2 à 12 joueurs présents, dont deux jouent', () => {
      assert.equal(pendule?.joueursMin, MINIMUM_PENDULE);
      assert.equal(pendule?.joueursMax, MAXIMUM_PENDULE);
      assert.equal(MINIMUM_PENDULE, 2);
      assert.equal(MAXIMUM_PENDULE, 12);
    });

    it('retrouve sa partie en cours sous la clé de sa session', () => {
      assert.equal(pendule?.cleSession, CLE_SESSION_PENDULE);
    });

    it('relance une partie avec les joueurs, les temps et l’option « Armageddon » retenus', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_PENDULE, {
        prenoms: ['Léa', 'Bruno'],
        minutes: [15, 5],
        ajout: 2,
        armageddon: true,
      });

      assert.deepEqual(
        (await pendule?.chargerConfigurationRetenue())?.(stockage, ['Tom', 'Bruno', 'Léa']),
        {
          prenoms: ['Léa', 'Bruno'],
          minutes: [15, 5],
          ajout: 2,
          armageddon: true,
        },
      );
    });

    it('propose de reprendre une partie arrêtée en chemin, pas une partie finie', () => {
      assert.equal(pendule?.partieAReprendre({ etape: { phase: 'tour' } }), true);
      assert.equal(pendule?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(pendule?.partieAReprendre(null), false);
    });
  });

  describe('Échec et paire', () => {
    const paire = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'echec-et-paire');

    it('est disponible, avec sa route chargée à la demande et son accroche', () => {
      assert.ok(paire !== undefined);
      assert.equal(typeof paire.routes, 'function');
      assert.equal(
        paire.accroche,
        'Une partie d’échecs où chacun a une paire de pièces secrète. Prends celle de l’autre, ou fais mat.',
      );
    });

    it('se lance de 2 à 12 joueurs présents, dont deux jouent', () => {
      assert.equal(paire?.joueursMin, MINIMUM_PAIRE);
      assert.equal(paire?.joueursMax, MAXIMUM_PAIRE);
      assert.equal(MINIMUM_PAIRE, 2);
      assert.equal(MAXIMUM_PAIRE, 12);
    });

    it('retrouve sa partie en cours sous la clé de sa session', () => {
      assert.equal(paire?.cleSession, CLE_SESSION_PAIRE);
    });

    it('relance une partie avec les joueurs, le temps et l’option retenus', async () => {
      const stockage = creerStockageEnMemoire();
      const reglages = {
        prenoms: ['Léa', 'Bruno'],
        avecPendule: true,
        minutes: [15, 5],
        ajout: 2,
        toucheEnSilence: true,
      };
      stockage.ecrire(CLE_REGLAGES_PAIRE, reglages);

      assert.deepEqual(
        (await paire?.chargerConfigurationRetenue())?.(stockage, ['Tom', 'Bruno', 'Léa']),
        reglages,
      );
    });

    it('propose de reprendre une partie arrêtée en chemin, pas une partie finie', () => {
      assert.equal(paire?.partieAReprendre({ etape: { phase: 'decouverte' } }), true);
      assert.equal(paire?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(paire?.partieAReprendre(null), false);
    });
  });

  describe('Échecs au dé', () => {
    const de = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'echecs-au-de');

    it('est disponible, avec sa route chargée à la demande et son accroche', () => {
      assert.ok(de !== undefined);
      assert.equal(typeof de.routes, 'function');
      assert.equal(
        de.accroche,
        'Aux échecs, le dé choisit quelle sorte de pièce tu joues. Prends le roi adverse pour gagner.',
      );
    });

    it('se lance de 2 à 12 joueurs présents, dont deux jouent', () => {
      assert.equal(de?.joueursMin, MINIMUM_ECHECS_AU_DE);
      assert.equal(de?.joueursMax, MAXIMUM_ECHECS_AU_DE);
      assert.equal(MINIMUM_ECHECS_AU_DE, 2);
      assert.equal(MAXIMUM_ECHECS_AU_DE, 12);
    });

    it('retrouve sa partie en cours sous la clé de sa session', () => {
      assert.equal(de?.cleSession, CLE_SESSION_ECHECS_AU_DE);
    });

    it('relance une partie avec les joueurs retenus, à leurs couleurs, sans pendule s’ils datent d’avant l’option', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, { prenoms: ['Léa', 'Bruno'] });

      assert.deepEqual(
        (await de?.chargerConfigurationRetenue())?.(stockage, ['Tom', 'Bruno', 'Léa']),
        { prenoms: ['Léa', 'Bruno'], avecPendule: false, minutes: [5, 5], ajout: 0 },
      );
    });

    it('relance une partie avec la pendule et ses temps retenus', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, {
        prenoms: ['Léa', 'Bruno'],
        avecPendule: true,
        minutes: [10, 3],
        ajout: 5,
      });

      assert.deepEqual((await de?.chargerConfigurationRetenue())?.(stockage, ['Bruno', 'Léa']), {
        prenoms: ['Léa', 'Bruno'],
        avecPendule: true,
        minutes: [10, 3],
        ajout: 5,
      });
    });

    it('propose de reprendre une partie arrêtée en chemin, pas une partie finie', () => {
      assert.equal(de?.partieAReprendre({ etape: { phase: 'tour' } }), true);
      assert.equal(de?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(de?.partieAReprendre(null), false);
    });
  });

  describe('La taupe', () => {
    const taupe = JEUX_DISPONIBLES.find((jeu) => jeu.id === 'la-taupe');

    it('est disponible, avec sa route chargée à la demande et son accroche', () => {
      assert.ok(taupe !== undefined);
      assert.equal(typeof taupe.routes, 'function');
      assert.equal(
        taupe.accroche,
        'Des échecs à deux contre deux. L’un des quatre veut faire perdre son camp : trouvez la taupe.',
      );
    });

    it('annonce le nombre de joueurs que le jeu accepte vraiment', () => {
      assert.equal(taupe?.joueursMin, MINIMUM_TAUPE);
      assert.equal(taupe?.joueursMax, MAXIMUM_TAUPE);
    });

    it('retrouve sa partie en cours sous la clé de sa session', () => {
      assert.equal(taupe?.cleSession, CLE_SESSION_TAUPE);
    });

    it('relance une partie avec les places et le temps retenus', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_TAUPE, {
        places: ['Léa', 'Bruno', 'Tom', 'Chloé'],
        minutes: 15,
      });

      assert.deepEqual(
        (await taupe?.chargerConfigurationRetenue())?.(stockage, [
          'Emma',
          'Tom',
          'Bruno',
          'Léa',
          'Chloé',
        ]),
        { prenoms: ['Léa', 'Bruno', 'Tom', 'Chloé', 'Emma'], minutes: 15 },
      );
    });

    it('propose de reprendre une partie arrêtée en chemin, pas une partie finie', () => {
      assert.equal(taupe?.partieAReprendre({ etape: { phase: 'jugement' } }), true);
      assert.equal(taupe?.partieAReprendre({ etape: { phase: 'fin' } }), false);
      assert.equal(taupe?.partieAReprendre(null), false);
    });
  });
});
