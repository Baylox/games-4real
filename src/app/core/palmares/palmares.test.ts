import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { PartieJouee } from '../historique/historique';
import type { Scores } from '../scores/scores';
import {
  archiverLaSoiree,
  compterLesParties,
  lirePalmares,
  MAXIMUM_SOIREES,
  tableauDesVictoires,
  type Palmares,
  type SoireeArchivee,
} from './palmares';

const partie = (jeu: string): PartieJouee => ({
  jeu,
  vainqueur: 'civils',
  joueurs: [{ prenom: 'Alice', role: 'civil', tourElimination: null }],
});

const NOEL = new Date(2026, 11, 24, 23, 30).getTime();
const LENDEMAIN = new Date(2026, 11, 25, 22, 0).getTime();

const SCORES: Scores = [
  { prenom: 'Alice', points: 4 },
  { prenom: 'Bruno', points: 12 },
  { prenom: 'Chloé', points: 4 },
  { prenom: 'David', points: 0 },
];

/** Une soirée archivée réduite à son classement, pour les calculs de victoires. */
function soiree(date: number, lignes: readonly [string, number, number][]): SoireeArchivee {
  return {
    date,
    classement: lignes.map(([prenom, points, rang]) => ({ rang, prenom, points })),
    parties: [],
  };
}

describe('compterLesParties', () => {
  it('compte les parties de chaque jeu, dans l’ordre où ils ont été joués', () => {
    assert.deepEqual(
      compterLesParties([
        partie('la-bombe'),
        partie('intrus'),
        partie('la-bombe'),
        partie('la-bombe'),
      ]),
      [
        { jeu: 'la-bombe', nombre: 3 },
        { jeu: 'intrus', nombre: 1 },
      ],
    );
  });

  it('compte aussi les parties d’un jeu retiré depuis', () => {
    assert.deepEqual(compterLesParties([partie('de-1-a-10'), partie('intrus')]), [
      { jeu: 'de-1-a-10', nombre: 1 },
      { jeu: 'intrus', nombre: 1 },
    ]);
  });

  it('ne compte rien sans partie', () => {
    assert.deepEqual(compterLesParties([]), []);
  });
});

describe('archiverLaSoiree', () => {
  it('place la soirée en tête du palmarès, avec sa date, son classement final et ses parties', () => {
    const palmares = archiverLaSoiree([], SCORES, [partie('intrus'), partie('intrus')], NOEL);

    assert.deepEqual(palmares, [
      {
        date: NOEL,
        classement: [
          { rang: 1, prenom: 'Bruno', points: 12 },
          { rang: 2, prenom: 'Alice', points: 4 },
          { rang: 2, prenom: 'Chloé', points: 4 },
          { rang: 4, prenom: 'David', points: 0 },
        ],
        parties: [{ jeu: 'intrus', nombre: 2 }],
      },
    ]);
  });

  it('range la soirée la plus récente avant les plus anciennes', () => {
    const premiere = archiverLaSoiree([], SCORES, [], NOEL);
    const seconde = archiverLaSoiree(premiere, [{ prenom: 'Alice', points: 3 }], [], LENDEMAIN);

    assert.deepEqual(
      seconde.map((archivee) => archivee.date),
      [LENDEMAIN, NOEL],
    );
  });

  it('n’archive pas une soirée sans aucun point', () => {
    const avant = archiverLaSoiree([], SCORES, [], NOEL);

    assert.deepEqual(archiverLaSoiree(avant, [], [partie('intrus')], LENDEMAIN), avant);
    assert.deepEqual(
      archiverLaSoiree(avant, [{ prenom: 'Alice', points: 0 }], [], LENDEMAIN),
      avant,
    );
  });

  it(`garde au plus ${MAXIMUM_SOIREES} soirées : les plus anciennes s’effacent`, () => {
    assert.equal(MAXIMUM_SOIREES, 30);
    let palmares: Palmares = [];
    for (let numero = 0; numero < MAXIMUM_SOIREES + 2; numero++) {
      palmares = archiverLaSoiree(palmares, SCORES, [], NOEL + numero);
    }

    assert.equal(palmares.length, MAXIMUM_SOIREES);
    assert.equal(palmares[0]?.date, NOEL + MAXIMUM_SOIREES + 1);
    assert.equal(palmares.at(-1)?.date, NOEL + 2);
  });
});

describe('tableauDesVictoires', () => {
  it('compte les soirées gagnées par prénom, du plus titré au moins titré', () => {
    const palmares = [
      soiree(3, [
        ['Bruno', 9, 1],
        ['Alice', 2, 2],
      ]),
      soiree(2, [
        ['Alice', 7, 1],
        ['Bruno', 5, 2],
      ]),
      soiree(1, [
        ['Bruno', 4, 1],
        ['Chloé', 1, 2],
      ]),
    ];

    assert.deepEqual(tableauDesVictoires(palmares), [
      { rang: 1, prenom: 'Bruno', victoires: 2 },
      { rang: 2, prenom: 'Alice', victoires: 1 },
    ]);
  });

  it('compte une victoire à chacun des premiers ex æquo', () => {
    const palmares = [
      soiree(2, [
        ['Chloé', 6, 1],
        ['Alice', 6, 1],
        ['Bruno', 1, 3],
      ]),
      soiree(1, [['Bruno', 3, 1]]),
    ];

    assert.deepEqual(tableauDesVictoires(palmares), [
      { rang: 1, prenom: 'Alice', victoires: 1 },
      { rang: 1, prenom: 'Bruno', victoires: 1 },
      { rang: 1, prenom: 'Chloé', victoires: 1 },
    ]);
  });

  it('saute les rangs après des ex æquo, comme au classement de la soirée', () => {
    const palmares = [
      soiree(3, [
        ['Chloé', 8, 1],
        ['Alice', 8, 1],
      ]),
      soiree(2, [
        ['Bruno', 5, 1],
        ['Chloé', 5, 1],
      ]),
      soiree(1, [
        ['Bruno', 4, 1],
        ['Chloé', 1, 2],
      ]),
    ];

    assert.deepEqual(tableauDesVictoires(palmares), [
      { rang: 1, prenom: 'Bruno', victoires: 2 },
      { rang: 1, prenom: 'Chloé', victoires: 2 },
      { rang: 3, prenom: 'Alice', victoires: 1 },
    ]);
  });

  it('range les ex æquo dans l’ordre alphabétique français, accents compris', () => {
    const palmares = [soiree(2, [['Zoé', 6, 1]]), soiree(1, [['Émile', 3, 1]])];

    assert.deepEqual(tableauDesVictoires(palmares), [
      { rang: 1, prenom: 'Émile', victoires: 1 },
      { rang: 1, prenom: 'Zoé', victoires: 1 },
    ]);
  });

  it('reconnaît un prénom écrit autrement et garde son écriture la plus récente', () => {
    const palmares = [soiree(2, [['Chloé', 6, 1]]), soiree(1, [['chloé ', 3, 1]])];

    assert.deepEqual(tableauDesVictoires(palmares), [{ rang: 1, prenom: 'Chloé', victoires: 2 }]);
  });

  it('est vide sans soirée archivée', () => {
    assert.deepEqual(tableauDesVictoires([]), []);
  });
});

describe('lirePalmares', () => {
  const valide = soiree(NOEL, [['Bruno', 12, 1]]);

  it('reprend un palmarès bien formé', () => {
    const lu = lirePalmares([{ ...valide, parties: [{ jeu: 'intrus', nombre: 2 }] }]);

    assert.deepEqual(lu, [{ ...valide, parties: [{ jeu: 'intrus', nombre: 2 }] }]);
  });

  it('ignore sans erreur une valeur qui n’est pas une liste', () => {
    for (const illisible of [null, undefined, 'palmarès', 12, { date: NOEL }]) {
      assert.deepEqual(lirePalmares(illisible), []);
    }
  });

  it('ignore sans erreur les soirées illisibles et garde les autres', () => {
    const lu = lirePalmares([
      null,
      'soirée',
      { ...valide, date: 'hier' },
      { ...valide, date: Number.NaN },
      { ...valide, classement: 'Bruno' },
      { ...valide, classement: [] },
      { ...valide, classement: [{ rang: 0, prenom: 'Bruno', points: 1 }] },
      { ...valide, classement: [{ rang: 1, prenom: ' ', points: 1 }] },
      { ...valide, classement: [{ rang: 1, prenom: 'Bruno', points: -1 }] },
      { ...valide, parties: [{ jeu: 'intrus', nombre: 0 }] },
      { ...valide, parties: [{ jeu: 3, nombre: 1 }] },
      { ...valide, parties: undefined },
      valide,
    ]);

    assert.deepEqual(lu, [valide]);
  });

  it('remet les soirées de la plus récente à la plus ancienne et n’en garde que trente', () => {
    const soirees = Array.from({ length: MAXIMUM_SOIREES + 5 }, (_, index) =>
      soiree(NOEL + index, [['Bruno', 1, 1]]),
    );

    const lu = lirePalmares(soirees);

    assert.equal(lu.length, MAXIMUM_SOIREES);
    assert.equal(lu[0]?.date, NOEL + MAXIMUM_SOIREES + 4);
    assert.equal(lu.at(-1)?.date, NOEL + 5);
  });
});
