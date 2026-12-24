import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { devinsDe, enTete, estTerminee, gains, pointsDe, totaux, verdicts } from './verdict';
import type { MancheJouee } from './types';

/** La manche racontée dans les règles : Alice 0, Bruno 1, Chloé 2, David 3. */
const MANCHE: MancheJouee = {
  premier: 0,
  contrats: ['paire', 'gourmand', 'discret', 'dernier'],
  plis: [0, 0, 3, 2, 1, 3],
  annonces: ['jumeau', 'suiveur', 'discret', 'discret'],
  accusations: [
    { cible: 3, contrat: 'dernier' },
    { cible: 0, contrat: 'jumeau' },
    { cible: 1, contrat: 'suiveur' },
    { cible: 0, contrat: 'gourmand' },
  ],
};

const points = (manche: MancheJouee): number[] => gains(manche).map(pointsDe);

/** Tous contre Bruno, à tort. Bruno accuse Alice, à tort aussi. */
const TOUS_CONTRE_BRUNO = MANCHE.accusations.map((_, id) => ({
  cible: id === 1 ? 0 : 1,
  contrat: 'suiveur' as const,
}));

describe('le verdict d’une manche', () => {
  it('réussi, raté, réussi, découvert : la manche racontée dans les règles', () => {
    assert.deepEqual(verdicts(MANCHE), ['reussi', 'rate', 'reussi', 'decouvert']);
  });

  it('un contrat raté reste raté, même deviné', () => {
    const accusations = [...MANCHE.accusations];
    accusations[0] = { cible: 1, contrat: 'gourmand' };
    assert.deepEqual(verdicts({ ...MANCHE, accusations }), ['reussi', 'rate', 'reussi', 'reussi']);
  });

  it('on ne se découvre pas soi-même, et une seule bonne accusation suffit', () => {
    const accusations = MANCHE.accusations.map(() => ({ cible: 2, contrat: 'discret' as const }));
    accusations[2] = { cible: 0, contrat: 'discret' };
    assert.equal(verdicts({ ...MANCHE, accusations })[2], 'decouvert');
    assert.deepEqual(devinsDe({ ...MANCHE, accusations }, 2), [0, 1, 3]);
  });
});

describe('les points d’une manche', () => {
  const RIEN = { rempli: 0, secret: 0, annonce: 0, leurre: 0, accusation: 0 } as const;

  it('suivent la manche racontée dans les règles', () => {
    assert.deepEqual(gains(MANCHE), [
      { ...RIEN, rempli: 1, secret: 1, leurre: 1, accusation: 1 },
      { ...RIEN, leurre: 1 },
      { ...RIEN, rempli: 1, secret: 1, annonce: 1 },
      { ...RIEN, rempli: 1 },
    ]);
    assert.deepEqual(points(MANCHE), [4, 1, 3, 1]);
  });

  it('une annonce vraie paie même un contrat deviné, jamais un contrat raté', () => {
    const [, bruno, , david] = gains({ ...MANCHE, annonces: MANCHE.contrats });
    assert.deepEqual(bruno, { ...RIEN, leurre: 1 });
    assert.deepEqual(david, { ...RIEN, rempli: 1, annonce: 1 });
  });

  it('sans annonces notées, l’ancien décompte : 2 points si réussi, rien si découvert', () => {
    assert.deepEqual(points({ ...MANCHE, annonces: undefined }), [4, 1, 2, 0]);
  });

  it('une accusation juste rapporte 1 point, même contre un contrat raté', () => {
    const accusations = [...MANCHE.accusations];
    accusations[0] = { cible: 1, contrat: 'gourmand' };
    assert.equal(gains({ ...MANCHE, accusations })[0].accusation, 1);
  });

  it('plusieurs accusations fausses ne rapportent qu’un point', () => {
    assert.equal(points({ ...MANCHE, accusations: TOUS_CONTRE_BRUNO })[1], 1);
  });

  it('un contrat découvert peut encore avoir trompé quelqu’un d’autre', () => {
    const accusations = [...MANCHE.accusations];
    accusations[1] = { cible: 3, contrat: 'jumeau' };
    assert.deepEqual(gains({ ...MANCHE, accusations })[3], { ...RIEN, rempli: 1, leurre: 1 });
  });

  it('attirer toutes les accusations rapporte moins que remplir son contrat en silence', () => {
    const [, attire, silencieux] = points({ ...MANCHE, accusations: TOUS_CONTRE_BRUNO });
    assert.ok(attire < silencieux);
  });
});

describe('la fin de la partie', () => {
  it('additionne les points de chacun', () => {
    assert.deepEqual(totaux([], 4), [0, 0, 0, 0]);
    assert.deepEqual(totaux([MANCHE, MANCHE], 4), [8, 2, 6, 2]);
  });

  it('s’arrête quand un joueur est seul en tête avec assez de points', () => {
    assert.equal(estTerminee([6, 5, 0], 7), false);
    assert.equal(estTerminee([7, 5, 0], 7), true);
    assert.equal(estTerminee([9, 8, 0], 7), true);
    assert.equal(estTerminee([9, 8, 0], 10), false);
  });

  it('continue tant que la tête est partagée', () => {
    assert.equal(estTerminee([8, 8, 0], 7), false);
  });

  it('désigne le ou les joueurs en tête', () => {
    assert.deepEqual(enTete([2, 1, 0]), [0]);
    assert.deepEqual(enTete([2, 1, 2]), [0, 2]);
  });
});
