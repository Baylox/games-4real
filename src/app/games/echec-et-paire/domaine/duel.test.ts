import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, figer, pourChaqueGraine } from './aides-test';
import {
  accuser,
  nouveauDuel,
  paireAdverseConnue,
  paireTouchee,
  peutAccuser,
  peutPrendre,
  PIECES,
  prendre,
  PRISES_PAR_TYPE_AU_PLUS,
  tirerLesPaires,
  type Duel,
} from './duel';
import type { Piece } from './types';

const LEA = 0;
const PAPI = 1;

/** L'exemple des règles : Léa (les blancs) a les tours, Papi (les noirs) les fous. */
const exemple = (accusations: readonly (1 | 2)[] = [1, 1]): Duel =>
  figer(nouveauDuel(['tour', 'fou'], accusations));

describe('le tirage des paires', () => {
  it('se fait parmi les tours, les fous et les cavaliers', () => {
    assert.deepEqual(PIECES, ['tour', 'fou', 'cavalier']);
    pourChaqueGraine((alea) => {
      const paires = tirerLesPaires(alea);
      assert.equal(paires.length, 2);
      for (const paire of paires) {
        assert.ok(PIECES.includes(paire), paire);
      }
    });
  });

  it('tire chaque paire indépendamment : chaque pièce sort, et deux joueurs ont parfois la même', () => {
    const blancs = new Set<Piece>();
    const noirs = new Set<Piece>();
    let memes = 0;
    pourChaqueGraine((alea) => {
      const [paireBlancs, paireNoirs] = tirerLesPaires(alea);
      blancs.add(paireBlancs);
      noirs.add(paireNoirs);
      memes += paireBlancs === paireNoirs ? 1 : 0;
    });

    assert.equal(blancs.size, 3);
    assert.equal(noirs.size, 3);
    assert.ok(memes > 50 && memes < 150, String(memes));
  });

  it('commence sans prise, sans paire fragile, avec les accusations de chacun', () => {
    assert.deepEqual(exemple([1, 2]), {
      paires: ['tour', 'fou'],
      prises: [
        { tour: 0, fou: 0, cavalier: 0 },
        { tour: 0, fou: 0, cavalier: 0 },
      ],
      accusations: [1, 2],
      fragiles: [false, false],
      devinees: [false, false],
    });
  });
});

describe('les prises déclarées', () => {
  it('« Raté » quand la pièce prise n’est pas de la paire adverse : Léa prend un cavalier', () => {
    const { duel, effet } = prendre(exemple(), LEA, 'cavalier');

    assert.equal(effet, 'rate');
    assert.deepEqual(duel.prises[LEA], { tour: 0, fou: 0, cavalier: 1 });
    assert.equal(paireTouchee(duel, PAPI), false);
  });

  it('« Touché » à la première pièce de la paire : elle devient connue de tous', () => {
    const { duel, effet } = prendre(exemple(), PAPI, 'tour');

    assert.equal(effet, 'touche');
    assert.equal(paireTouchee(duel, LEA), true);
    assert.equal(paireTouchee(duel, PAPI), false);
    assert.equal(paireAdverseConnue(duel, PAPI), true);
  });

  it('la deuxième pièce de la paire fait gagner le preneur', () => {
    const touche = figer(prendre(exemple(), LEA, 'fou').duel);
    const { effet } = prendre(touche, LEA, 'fou');

    assert.equal(effet, 'paire-prise');
  });

  it('une seule prise suffit quand la paire est fragile', () => {
    const fragile = figer(accuser(exemple(), LEA, 'fou').duel);

    assert.equal(prendre(fragile, LEA, 'fou').effet, 'paire-prise');
  });

  it('ne compte pas plus de deux prises par type de pièce : un pion devient toujours une dame', () => {
    assert.equal(PRISES_PAR_TYPE_AU_PLUS, 2);
    let duel = exemple();
    duel = figer(prendre(duel, LEA, 'cavalier').duel);
    assert.equal(peutPrendre(duel, LEA, 'cavalier'), true);
    duel = figer(prendre(duel, LEA, 'cavalier').duel);

    assert.equal(peutPrendre(duel, LEA, 'cavalier'), false);
    assert.equal(peutPrendre(duel, LEA, 'tour'), true);
    assert.equal(peutPrendre(duel, PAPI, 'cavalier'), true);
    assert.throws(() => prendre(duel, LEA, 'cavalier'), erreurDeCode('DEUX_PRISES_AU_PLUS'));
  });
});

describe('les accusations', () => {
  it('juste : la paire adverse devient fragile, et l’accusateur la connaît', () => {
    const { duel, effet } = accuser(exemple(), LEA, 'fou');

    assert.equal(effet, 'bien-vu');
    assert.deepEqual(duel.fragiles, [false, true]);
    assert.deepEqual(duel.accusations, [0, 1]);
    assert.equal(paireAdverseConnue(duel, LEA), true);
    assert.equal(paireTouchee(duel, PAPI), false);
  });

  it('fausse : c’est la paire de l’accusateur qui devient fragile', () => {
    const { duel, effet } = accuser(exemple(), LEA, 'cavalier');

    assert.equal(effet, 'fausse-accusation');
    assert.deepEqual(duel.fragiles, [true, false]);
    assert.deepEqual(duel.accusations, [0, 1]);
    assert.equal(paireAdverseConnue(duel, LEA), false);
    // Papi n'a plus besoin que d'une tour.
    assert.equal(prendre(figer(duel), PAPI, 'tour').effet, 'paire-prise');
  });

  it('se comptent : une chacun, deux pour le joueur choisi', () => {
    let duel = exemple([2, 1]);
    assert.equal(peutAccuser(duel, LEA), true);
    duel = figer(accuser(duel, LEA, 'cavalier').duel);
    assert.equal(duel.accusations[LEA], 1);
    assert.equal(peutAccuser(duel, LEA), true);
    duel = figer(accuser(duel, LEA, 'tour').duel);

    assert.equal(duel.accusations[LEA], 0);
    assert.equal(peutAccuser(duel, LEA), false);
    assert.throws(() => accuser(duel, LEA, 'fou'), erreurDeCode('PLUS_D_ACCUSATION'));
    assert.equal(peutAccuser(duel, PAPI), true);
  });

  it('ne se font plus quand la paire adverse est déjà connue : après « Touché » ou « Bien vu »', () => {
    const touche = figer(prendre(exemple([2, 2]), LEA, 'fou').duel);
    assert.equal(peutAccuser(touche, LEA), false);
    assert.throws(() => accuser(touche, LEA, 'fou'), erreurDeCode('PAIRE_DEJA_CONNUE'));

    const devinee = figer(accuser(exemple([2, 2]), LEA, 'fou').duel);
    assert.equal(peutAccuser(devinee, LEA), false);
    assert.equal(peutAccuser(devinee, PAPI), true);
  });
});
