import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, figer, pourChaqueGraine } from './aides-test';
import {
  accuser,
  ACCUSATIONS_PAR_JOUEUR,
  nouveauDuel,
  paireAdverseConnue,
  paireAdverseDeduite,
  paireConnueDeTous,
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

/** L'exemple des règles : Léa (les blancs) a les tours, Bruno (les noirs) les fous. */
const exemple = (): Duel => figer(nouveauDuel(['tour', 'fou']));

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

  it('commence sans prise, sans paire fragile, avec une accusation chacun', () => {
    assert.equal(ACCUSATIONS_PAR_JOUEUR, 1);
    assert.deepEqual(exemple(), {
      paires: ['tour', 'fou'],
      prises: [
        { tour: 0, fou: 0, cavalier: 0 },
        { tour: 0, fou: 0, cavalier: 0 },
      ],
      accusations: [1, 1],
      fragiles: [false, false],
      devinees: [false, false],
      enSilence: false,
    });
  });

  it('retient l’option « Touché en silence » quand elle est choisie', () => {
    assert.equal(nouveauDuel(['tour', 'fou'], true).enSilence, true);
    assert.equal(nouveauDuel(['tour', 'fou']).enSilence, false);
  });
});

describe('les prises déclarées', () => {
  it('« Manqué » quand la pièce prise n’est pas de la paire adverse : Léa prend un cavalier', () => {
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
    assert.equal(paireConnueDeTous(duel, LEA), true);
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
    // Bruno n'a plus besoin que d'une tour.
    assert.equal(prendre(figer(duel), PAPI, 'tour').effet, 'paire-prise');
  });

  it('se comptent : une seule chacun', () => {
    const duel = figer(accuser(exemple(), LEA, 'cavalier').duel);

    assert.equal(duel.accusations[LEA], 0);
    assert.equal(peutAccuser(duel, LEA), false);
    assert.throws(() => accuser(duel, LEA, 'tour'), erreurDeCode('PLUS_D_ACCUSATION'));
    // Bruno a toujours la sienne, et sa paire est intacte.
    assert.equal(peutAccuser(duel, PAPI), true);
  });

  it('laissent fragile une paire déjà fragile : chacun se trompe une fois, les deux restent fragiles', () => {
    const leaSeTrompe = figer(accuser(exemple(), LEA, 'cavalier').duel);
    const { duel, effet } = accuser(leaSeTrompe, PAPI, 'cavalier');

    assert.equal(effet, 'fausse-accusation');
    assert.deepEqual(duel.fragiles, [true, true]);
    assert.deepEqual(duel.accusations, [0, 0]);
    // Bruno n'a toujours besoin que d'une tour, et Léa que d'un fou.
    assert.equal(prendre(figer(duel), PAPI, 'tour').effet, 'paire-prise');
    assert.equal(prendre(figer(duel), LEA, 'fou').effet, 'paire-prise');
  });

  it('ne se font plus quand la paire adverse est déjà connue, après « Touché »', () => {
    const touche = figer(prendre(exemple(), LEA, 'fou').duel);

    assert.equal(peutAccuser(touche, LEA), false);
    assert.throws(() => accuser(touche, LEA, 'tour'), erreurDeCode('PAIRE_DEJA_CONNUE'));
  });

  it('ne se font plus quand il ne reste qu’une paire possible : il faut avoir un doute', () => {
    const unTypeManque = figer(prendre(exemple(), LEA, 'tour').duel);
    assert.equal(paireAdverseDeduite(unTypeManque, LEA), false);
    assert.equal(peutAccuser(unTypeManque, LEA), true);

    // Deux tours prises n'écartent qu'un type.
    const deuxTours = figer(prendre(unTypeManque, LEA, 'tour').duel);
    assert.equal(peutAccuser(deuxTours, LEA), true);

    const deuxTypesManques = figer(prendre(unTypeManque, LEA, 'cavalier').duel);
    assert.equal(paireAdverseDeduite(deuxTypesManques, LEA), true);
    assert.equal(peutAccuser(deuxTypesManques, LEA), false);
    assert.throws(() => accuser(deuxTypesManques, LEA, 'fou'), erreurDeCode('PAIRE_DEJA_CONNUE'));
    // L'autre joueur, lui, n'a rien appris.
    assert.equal(peutAccuser(deuxTypesManques, PAPI), true);

    // Il faut alors prendre les deux pièces.
    const touche = prendre(deuxTypesManques, LEA, 'fou');
    assert.equal(touche.effet, 'touche');
    assert.equal(prendre(touche.duel, LEA, 'fou').effet, 'paire-prise');
  });

  it('restent possibles en silence après deux types pris : rien ne dit s’ils étaient manqués', () => {
    let duel = figer(nouveauDuel(['tour', 'fou'], true));
    duel = figer(prendre(duel, LEA, 'tour').duel);
    duel = figer(prendre(duel, LEA, 'cavalier').duel);
    assert.equal(paireAdverseDeduite(duel, LEA), false);
    assert.equal(peutAccuser(duel, LEA), true);
  });

  it('demandent une paire intacte : il faut avoir quelque chose à perdre', () => {
    const touchee = figer(prendre(exemple(), PAPI, 'tour').duel);
    assert.equal(peutAccuser(touchee, LEA), false);
    assert.throws(() => accuser(touchee, LEA, 'cavalier'), erreurDeCode('PAIRE_PAS_INTACTE'));

    const fragile = figer({ ...exemple(), fragiles: [true, false] });
    assert.equal(peutAccuser(fragile, LEA), false);
    assert.throws(() => accuser(fragile, LEA, 'cavalier'), erreurDeCode('PAIRE_PAS_INTACTE'));
  });
});

describe('l’option « Touché en silence »', () => {
  /** L'exemple des règles, avec l'option : Léa a les tours, Bruno les fous. */
  const enSilence = (): Duel => figer(nouveauDuel(['tour', 'fou'], true));

  it('annonce de la même façon une prise ratée et une première pièce de la paire', () => {
    const rate = prendre(enSilence(), LEA, 'cavalier');
    const touche = prendre(enSilence(), LEA, 'fou');

    assert.equal(rate.effet, 'prise-notee');
    assert.equal(touche.effet, 'prise-notee');
  });

  it('ne rend pas la paire connue à la première prise : elle reste secrète pour tous', () => {
    const { duel } = prendre(enSilence(), LEA, 'fou');

    assert.equal(paireTouchee(duel, PAPI), true);
    assert.equal(paireConnueDeTous(duel, PAPI), false);
    assert.equal(paireAdverseConnue(duel, LEA), false);
  });

  it('laisse accuser le joueur touché, et le preneur qui ne sait pas qu’il a touché', () => {
    const duel = figer(prendre(enSilence(), LEA, 'fou').duel);

    assert.equal(peutAccuser(duel, PAPI), true);
    assert.equal(peutAccuser(duel, LEA), true);
    assert.equal(accuser(duel, PAPI, 'tour').effet, 'bien-vu');
  });

  it('une accusation juste après un « Touché » silencieux fait gagner à la prise suivante', () => {
    let duel = figer(prendre(enSilence(), LEA, 'fou').duel);
    const accusation = accuser(duel, LEA, 'fou');
    duel = figer(accusation.duel);

    assert.equal(accusation.effet, 'bien-vu');
    assert.deepEqual(duel.fragiles, [false, true]);
    assert.equal(prendre(duel, LEA, 'fou').effet, 'paire-prise');
  });

  it('ne change ni la victoire à la deuxième pièce, ni la paire fragile prise d’un coup', () => {
    const touche = figer(prendre(enSilence(), LEA, 'fou').duel);
    assert.equal(prendre(touche, LEA, 'fou').effet, 'paire-prise');

    const fragile = figer(accuser(enSilence(), PAPI, 'cavalier').duel);
    assert.equal(prendre(fragile, LEA, 'fou').effet, 'paire-prise');
  });

  it('garde une fausse accusation coûteuse : une paire fragile ne peut plus accuser', () => {
    const fragile = figer(accuser(enSilence(), LEA, 'cavalier').duel);

    assert.equal(peutAccuser(fragile, LEA), false);
  });
});
