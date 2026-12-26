import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { prenoms } from '../domaine/aides-test';
import {
  ALICE,
  ancienne,
  BRUNO,
  CHLOE,
  DAVID,
  demarrer,
  demarrerSansVol,
  EMMA,
  faireSonnerChez,
  finir,
  lireLesCartes,
  LISTES,
  passerALAccusation,
  passerAuCompte,
  passerLaNuit,
  tenirLAppel,
} from './aides-test';
import { CLE_DEJA_VUS_NUIT } from './cles';
import { configurationRetenue } from './configuration-retenue';
import { lireDejaVus, retenir } from './deja-vus';
import { partieAReprendre } from './reprise';
import {
  commencerLaNuit,
  decrocher,
  passerALaDesignation,
  passerAuxAccuses,
  relireUneCarte,
} from './session';
import { estSessionNuit } from './validation';

const relire = (session: unknown): unknown => JSON.parse(JSON.stringify(session));

const enChemin = [
  demarrer(),
  lireLesCartes(),
  relireUneCarte(lireLesCartes()),
  commencerLaNuit(lireLesCartes()),
  decrocher(commencerLaNuit(lireLesCartes()), () => 0.4),
  tenirLAppel(commencerLaNuit(lireLesCartes())),
  passerLaNuit([]),
  passerALaDesignation(passerLaNuit([])),
  faireSonnerChez(passerLaNuit([]), DAVID),
  passerLaNuit([BRUNO], demarrer(7, [1, 4, 6])),
  passerLaNuit([BRUNO], demarrer(4, [1, 4])),
  passerLaNuit([BRUNO, CHLOE, DAVID]),
  passerAuCompte([BRUNO, CHLOE, DAVID]),
  passerALAccusation([BRUNO, CHLOE, DAVID]),
  passerAuxAccuses(passerALAccusation([BRUNO, CHLOE, DAVID])),
];
const finies = [
  finir([BRUNO, CHLOE, DAVID], [BRUNO]),
  finir([BRUNO, EMMA, CHLOE], 'egalite'),
  finir([CHLOE, DAVID], null, demarrerSansVol()),
  finir([BRUNO, EMMA, CHLOE], [BRUNO, EMMA]),
];

describe('une partie enregistrée', () => {
  it('se relit telle quelle, à chaque étape', () => {
    for (const session of [...enChemin, ...finies]) {
      assert.equal(estSessionNuit(relire(session)), true, JSON.stringify(session.etape));
    }
  });

  it('commencée avec un appel de moins, se relit jusqu’à la fin', () => {
    const cinq = ancienne(demarrer());
    for (const session of [
      cinq,
      lireLesCartes(cinq),
      passerLaNuit([BRUNO], cinq),
      passerLaNuit([BRUNO, CHLOE], cinq),
      finir([BRUNO, CHLOE], [BRUNO], cinq),
      finir([CHLOE, DAVID], null, cinq),
      ancienne(demarrer(6)),
    ]) {
      assert.equal(estSessionNuit(relire(session)), true, JSON.stringify(session.etape));
    }
  });

  it('se propose à la reprise tant qu’elle n’est pas finie', () => {
    for (const session of enChemin) {
      assert.equal(partieAReprendre(relire(session)), true, session.etape.phase);
    }
    for (const session of finies) {
      assert.equal(partieAReprendre(relire(session)), false);
    }
    for (const valeur of [null, undefined, 'partie', 3, [], {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });

  it('est refusée si elle est abîmée', () => {
    const debut = demarrer();
    const aube = passerLaNuit([BRUNO, CHLOE, DAVID]);
    const fin = finies[0];
    const nuit = passerLaNuit([]);
    const deuxVols = finies[3];
    const sansVol = passerAuCompte([CHLOE, DAVID], demarrerSansVol());
    for (const abimee of [
      null,
      'nuit',
      [],
      {},
      { ...debut, version: 99 },
      { ...debut, configuration: { prenoms: ['Alice'] } },
      { ...debut, voleurs: [1] },
      { ...debut, voleurs: [1, 1] },
      { ...debut, voleurs: [1, 9] },
      { ...debut, premier: 5 },
      { ...debut, fiches: [] },
      { ...debut, fiches: debut.fiches.slice(0, 2) },
      { ...debut, fiches: [...debut.fiches, debut.fiches[0]] },
      ancienne(demarrer(4, [1, 4])),
      ancienne(demarrer(7, [1, 4, 6])),
      { ...ancienne(debut), etape: { phase: 'aube' } },
      { ...debut, fiches: debut.fiches.map((fiche) => ({ ...fiche, questions: ['une'] })) },
      { ...debut, fiches: debut.fiches.map((fiche) => ({ ...fiche, jeu: { question: 2 } })) },
      { ...debut, etape: { phase: 'cartes', joueur: 5, vu: false } },
      { ...debut, etape: { phase: 'appel', ecran: 0 } },
      { ...debut, etape: { phase: 'aube' } },
      { ...debut, etape: { phase: 'fin' } },
      { ...debut, etape: { phase: 'autre' } },
      { ...debut, etape: { phase: 'relecture', retour: { phase: 'fin' }, joueur: null } },
      { ...aube, appels: aube.appels.map((appel) => ({ ...appel, joueur: 0 })) },
      { ...aube, appels: aube.appels.map((appel) => ({ ...appel, recit: null })) },
      { ...aube, appels: aube.appels.slice(0, 3) },
      { ...fin, accuses: null },
      { ...fin, accuses: [EMMA] },
      { ...fin, etape: { phase: 'nuit', appel: 4 } },
      { ...deuxVols, accuses: [BRUNO] },
      { ...deuxVols, etape: { phase: 'nuit', appel: 0 }, accuses: [EMMA] },
      { ...sansVol, etape: { phase: 'accusation', tour: 1 } },
      {
        ...sansVol,
        etape: { phase: 'relecture', retour: { phase: 'accusation', tour: 1 }, joueur: null },
      },
      { ...sansVol, etape: { phase: 'accuses', tour: 1 } },
      { ...nuit, etape: { phase: 'sonnerie', joueur: ALICE, tirage: false } },
      { ...nuit, repondeur: null, etape: { phase: 'repondeur' } },
    ]) {
      assert.equal(estSessionNuit(relire(abimee)), false, JSON.stringify(abimee));
    }
  });
});

describe('ce que l’appareil a déjà montré', () => {
  it('est vide sur un appareil neuf, ou si la valeur est illisible', () => {
    for (const abime of [
      null,
      'zoo',
      { questions: 'a' },
      { questions: [1], reactions: [], jeux: [] },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_DEJA_VUS_NUIT, abime);
      assert.deepEqual(lireDejaVus(stockage), { questions: [], reactions: [], jeux: [] });
    }
  });

  it('s’allonge à chaque partie, puis repart de la dernière une fois la liste passée', () => {
    const stockage = creerStockageEnMemoire();
    retenir(stockage, LISTES, demarrer().fiches);
    const vus = lireDejaVus(stockage);
    assert.deepEqual([vus.questions.length, vus.reactions.length, vus.jeux.length], [8, 4, 4]);
    const courte = { ...LISTES, jeux: vus.jeux };
    retenir(stockage, courte, demarrer().fiches.slice(0, 1));
    assert.equal(lireDejaVus(stockage).jeux.length, 1);
    assert.equal(lireDejaVus(stockage).questions.length, 8);
  });
});

it('la configuration d’une nouvelle partie ne tient qu’aux joueurs présents', () => {
  const stockage = creerStockageEnMemoire();
  assert.deepEqual(configurationRetenue(stockage, prenoms(5)), { prenoms: prenoms(5) });
  assert.equal(configurationRetenue(stockage, prenoms(3)), null);
  assert.equal(configurationRetenue(stockage, prenoms(9)), null);
});
