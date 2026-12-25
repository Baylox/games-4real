import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { TEINTES, type Teinte } from '../../../shared/ui/teintes';
import {
  ALICE,
  ancienne,
  BRUNO,
  CHLOE,
  DAVID,
  demarrer,
  EMMA,
  faireSonnerChez,
  finir,
  lireLesCartes,
  passerALAccusation,
  passerAuCompte,
  passerLaNuit,
  tenirLAppel,
} from '../session/aides-test';
import {
  avancerLAppel,
  choisirLaCarteARelire,
  commencerLaNuit,
  decrocher,
  passerALaDesignation,
  passerAuxAccuses,
  relireUneCarte,
} from '../session/session';
import type { SessionNuit } from '../session/types';
import { cleDeLEcran } from './ecran';
import { aideDuRecit } from './libelles';
import { vueDeLaPartie, type VuePartie } from './vue-partie';

const teinteDe = (prenom: string): Teinte => TEINTES[prenom.length % TEINTES.length];
const vue = (session: SessionNuit): VuePartie => vueDeLaPartie(session, teinteDe);

const prenomsDe = (joueurs: readonly { readonly prenom: string }[]): string[] =>
  joueurs.map(({ prenom }) => prenom);

describe('ce que montrent les écrans', () => {
  it('une carte à la fois ; un voleur y lit le nom de ses complices', () => {
    const alice = vue(demarrer());
    assert.ok(alice.phase === 'cartes');
    assert.equal(alice.voleur, false);
    assert.deepEqual(alice.complices, []);
    assert.equal(alice.nombreDeVoleurs, 2);
    assert.equal(JSON.stringify(alice).includes('Bruno'), false);
    const bruno = vue(choisirLaCarteARelire(relireUneCarte(lireLesCartes()), BRUNO));
    assert.ok(bruno.phase === 'relecture');
    assert.equal(bruno.voleur, true);
    assert.deepEqual(prenomsDe(bruno.complices), ['Emma']);
  });

  it('à 4, un voleur peut avoir le dormeur pour complice', () => {
    const debut = demarrer(4, [BRUNO, 4]);
    const carte = vue(choisirLaCarteARelire(relireUneCarte(lireLesCartes(debut)), BRUNO));
    assert.ok(carte.phase === 'relecture');
    assert.deepEqual(prenomsDe(carte.complices), ['Le dormeur']);
    const choix = vue(relireUneCarte(lireLesCartes(debut)));
    assert.ok(choix.phase === 'choix-relecture');
    assert.equal(choix.joueurs.length, 4);
  });

  it('rien ne révèle un camp tant que la nuit n’est pas rejouée', () => {
    const interdits = /"(voleurs?|vole|complices|tuyau)"/;
    for (const session of [
      lireLesCartes(),
      commencerLaNuit(lireLesCartes()),
      tenirLAppel(commencerLaNuit(lireLesCartes())),
      passerLaNuit([]),
      passerALaDesignation(passerLaNuit([])),
      passerLaNuit([BRUNO, CHLOE, DAVID]),
      passerAuCompte([BRUNO, CHLOE, DAVID]),
      passerALAccusation([BRUNO, CHLOE, DAVID]),
      passerAuxAccuses(passerALAccusation([BRUNO, CHLOE, DAVID])),
    ]) {
      assert.doesNotMatch(JSON.stringify(vue(session)), interdits, session.etape.phase);
    }
  });

  it('l’appel a les mêmes écrans pour un voleur et pour un honnête', () => {
    const ecrans = (premier: number): string[][] => {
      const sonnerie = commencerLaNuit(lireLesCartes({ ...demarrer(), premier }));
      let session = decrocher(sonnerie, () => 0.4);
      const suite: string[][] = [];
      while (session.etape.phase === 'appel') {
        const ecran = vue(session);
        assert.ok(ecran.phase === 'appel');
        suite.push([ecran.contenu.genre, ...Object.keys(ecran).sort()]);
        session = avancerLAppel(session);
      }
      return suite;
    };
    assert.deepEqual(ecrans(ALICE), ecrans(BRUNO));
    assert.deepEqual(
      ecrans(ALICE).map(([genre]) => genre),
      ['question', 'question', 'tuyau', 'question', 'raccrocher'],
    );
  });

  it('le petit jeu n’accompagne qu’une des deux premières questions', () => {
    let session = decrocher(commencerLaNuit(lireLesCartes()), () => 0.4);
    const jeux: (string | null)[] = [];
    while (session.etape.phase === 'appel') {
      const ecran = vue(session);
      if (ecran.phase === 'appel' && ecran.contenu.genre === 'question') {
        jeux.push(ecran.contenu.jeu);
      }
      session = avancerLAppel(session);
    }
    assert.equal(jeux.filter((jeu) => jeu !== null).length, 1);
    assert.equal(jeux[2], null);
  });

  it('le récit propose toute la tablée sauf celui qui raconte', () => {
    const recit = vue(tenirLAppel(faireSonnerChez(passerLaNuit([]), DAVID)));
    assert.ok(recit.phase === 'recit');
    assert.equal(recit.joueur.prenom, 'David');
    assert.deepEqual(prenomsDe(recit.autres), ['Alice', 'Bruno', 'Chloé', 'Emma']);
    assert.equal(recit.racontees.length, 1);
  });

  it('les récits restent affichés au débat et à l’accusation', () => {
    const debat = vue(passerLaNuit([BRUNO]));
    assert.ok(debat.phase === 'debat');
    assert.deepEqual(prenomsDe(debat.recits.map(({ joueur }) => joueur)), ['Alice', 'Bruno']);
    assert.equal(debat.numero, 3);
    assert.deepEqual(prenomsDe(debat.candidats), ['Chloé', 'David', 'Emma']);
    const accusation = vue(passerALAccusation([BRUNO, EMMA, CHLOE]));
    assert.ok(accusation.phase === 'accusation');
    assert.equal(accusation.vols, 2);
    assert.equal(accusation.recits.length, 4);
  });

  it('à l’aube, seuls ceux qui ont décroché peuvent être accusés', () => {
    for (const session of [
      passerAuCompte([BRUNO, CHLOE, DAVID]),
      passerALAccusation([BRUNO, CHLOE, DAVID]),
      passerAuxAccuses(passerALAccusation([BRUNO, CHLOE, DAVID])),
    ]) {
      const aube = vue(session);
      assert.ok(aube.phase === 'compte' || aube.phase === 'accusation' || aube.phase === 'accuses');
      assert.deepEqual(prenomsDe(aube.candidats), ['Alice', 'Bruno', 'Chloé', 'David']);
    }
  });

  it('au débat, on questionne celui qui vient de raccrocher', () => {
    const premier = vue(passerLaNuit([]));
    assert.ok(premier.phase === 'debat');
    assert.equal(premier.interroge.prenom, 'Alice');
    assert.equal(premier.questions.length, 2);
    const deuxieme = vue(passerLaNuit([BRUNO]));
    assert.ok(deuxieme.phase === 'debat');
    assert.equal(deuxieme.interroge.prenom, 'Bruno');
    assert.equal(deuxieme.questions.length, 3);
  });

  it('en cas d’égalité, celui qui vient de raccrocher choisit', () => {
    const designation = vue(passerALaDesignation(passerLaNuit([BRUNO])));
    assert.ok(designation.phase === 'designation');
    assert.equal(designation.arbitre.prenom, 'Bruno');
  });

  it('annonce les appels de la partie, même commencée avec trois appels', () => {
    const totaux = [demarrer(), ancienne(demarrer())].map((debut) => {
      const annonce = vue(lireLesCartes(debut));
      return annonce.phase === 'annonce' ? annonce.total : null;
    });
    assert.deepEqual(totaux, [4, 3]);
  });

  it('avant de raccrocher, chacun lit l’aide de son camp', () => {
    const aide = (premier: number): string => {
      let session = decrocher(
        commencerLaNuit(lireLesCartes({ ...demarrer(), premier })),
        () => 0.4,
      );
      while (session.etape.phase === 'appel' && session.etape.ecran < 4) {
        session = avancerLAppel(session);
      }
      const ecran = vue(session);
      assert.ok(ecran.phase === 'appel' && ecran.contenu.genre === 'raccrocher');
      return ecran.contenu.aide;
    };
    assert.equal(aide(BRUNO), aideDuRecit(true));
    assert.equal(aide(ALICE), aideDuRecit(false));
  });

  it('la nuit se rejoue avec les questions, le vrai indice, le récit et le vol', () => {
    const fin = vue(finir([BRUNO, CHLOE, DAVID], [BRUNO]));
    assert.ok(fin.phase === 'fin');
    assert.equal(fin.vainqueur, 'honnetes');
    assert.deepEqual(
      fin.appels.map(({ joueur, vole }) => [joueur.prenom, vole]),
      [
        ['Alice', false],
        ['Bruno', true],
        ['Chloé', false],
        ['David', false],
      ],
    );
    assert.equal(fin.appels[0].questions.length, 3);
    assert.deepEqual(prenomsDe(fin.voleurs), ['Bruno', 'Emma']);
    assert.deepEqual(prenomsDe(fin.accuses ?? []), ['Bruno']);
  });

  it('la fin met à l’honneur tout le camp vainqueur, et lui seul', () => {
    const maison = vue(finir([BRUNO, CHLOE, DAVID], [BRUNO]));
    assert.ok(maison.phase === 'fin');
    assert.deepEqual(prenomsDe(maison.gagnants), ['Alice', 'Chloé', 'David']);
    const voleurs = vue(finir([BRUNO, CHLOE, DAVID], [CHLOE]));
    assert.ok(voleurs.phase === 'fin');
    assert.deepEqual(prenomsDe(voleurs.gagnants), ['Bruno', 'Emma']);
  });

  it('chaque étape a sa clé d’écran', () => {
    const sonnerie = commencerLaNuit(lireLesCartes());
    const appel = decrocher(sonnerie, () => 0.4);
    const cles = [
      demarrer(),
      lireLesCartes(),
      sonnerie,
      appel,
      avancerLAppel(appel),
      tenirLAppel(sonnerie),
      passerLaNuit([]),
      passerLaNuit([BRUNO]),
      passerLaNuit([BRUNO, CHLOE, DAVID]),
    ].map((session) => cleDeLEcran(vue(session)));
    assert.equal(new Set(cles).size, cles.length);
  });
});
