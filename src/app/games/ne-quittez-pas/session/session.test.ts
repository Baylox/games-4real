import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, mulberry32, pourChaqueGraine, prenoms } from '../domaine/aides-test';
import { memePaire, sontDuMemeCamp } from '../domaine/tirage';
import type { Paire } from '../domaine/types';
import type { SessionNuit } from './types';
import {
  ALICE,
  ancienne,
  BRUNO,
  CHLOE,
  DAVID,
  demarrer,
  demarrerSansVol,
  direLeTuyau,
  EMMA,
  faireSonnerChez,
  finir,
  lireLesCartes,
  LISTES,
  NEUF,
  passerALAccusation,
  passerAuCompte,
  passerLaNuit,
  tenirLAppel,
} from './aides-test';
import {
  accuser,
  avancerLAppel,
  choisirLaCarteARelire,
  commencerLaNuit,
  compterLesTableaux,
  decrocher,
  demarrerSession,
  designer,
  egaliteALAccusation,
  pairesRacontees,
  passerALaDesignation,
  passerApresLeCompte,
  passerAuxAccuses,
  passerLaCarte,
  passerLeRepondeur,
  peuventDecrocher,
  poursuivreLeRecit,
  raconter,
  rejouer,
  relireLeTuyau,
  relireUneCarte,
  reprendre,
  revenirEnArriere,
  voirLaCarte,
} from './session';

describe('le début d’une partie', () => {
  it('tire les voleurs, qui décroche en premier et ce que l’informateur dira', () => {
    for (const [nombre, sieges, voleurs, appels] of [
      [4, 5, 2, 3],
      [5, 5, 2, 4],
      [6, 6, 2, 5],
      [8, 8, 3, 3],
    ] as const) {
      pourChaqueGraine((alea) => {
        const session = demarrerSession({ prenoms: prenoms(nombre) }, LISTES, NEUF, alea);
        assert.equal(session.voleurs.length, voleurs);
        assert.ok(session.voleurs.every((id) => id < sieges));
        assert.ok(session.premier < nombre, 'le dormeur ne décroche pas');
        assert.equal(session.fiches.length, appels);
        assert.deepEqual(session.etape, { phase: 'cartes', joueur: 0, vu: false });
      });
    }
  });

  it('ne pose jamais deux fois la même question dans la nuit', () => {
    pourChaqueGraine((alea) => {
      const { fiches } = demarrerSession({ prenoms: prenoms(6) }, LISTES, NEUF, alea);
      const questions = fiches.flatMap((fiche) => fiche.questions);
      assert.equal(questions.length, 15);
      assert.equal(new Set(questions).size, 15);
      assert.equal(new Set(fiches.map((fiche) => fiche.jeu.texte)).size, 5);
      for (const { questions: posees, jeu } of fiches) {
        assert.ok(LISTES.questions.includes(posees[0]) && LISTES.questions.includes(posees[1]));
        assert.ok(LISTES.reactions.includes(posees[2]), 'la dernière réagit au tuyau');
        assert.ok(jeu.question === 0 || jeu.question === 1);
      }
    });
  });

  it('évite ce que l’appareil a déjà posé', () => {
    const dejaVus = { ...NEUF, questions: LISTES.questions.slice(0, 10) };
    const { fiches } = demarrerSession({ prenoms: prenoms(5) }, LISTES, dejaVus, Math.random);
    for (const { questions } of fiches) {
      assert.equal(dejaVus.questions.includes(questions[0]), false);
      assert.equal(dejaVus.questions.includes(questions[1]), false);
    }
  });
});

describe('les cartes', () => {
  it('se lisent une à une, puis le téléphone annonce la nuit', () => {
    const debut = demarrer();
    assert.throws(() => passerLaCarte(debut), erreurDeCode('CARTE_PAS_VUE'));
    const lue = voirLaCarte(debut);
    assert.equal(voirLaCarte(lue), lue);
    assert.deepEqual(passerLaCarte(lue).etape, { phase: 'cartes', joueur: 1, vu: false });
    assert.deepEqual(lireLesCartes().etape, { phase: 'annonce' });
  });
});

describe('un appel', () => {
  const sonnerie = commencerLaNuit(lireLesCartes());

  it('sonne d’abord chez quelqu’un tiré au sort', () => {
    assert.deepEqual(sonnerie.etape, { phase: 'sonnerie', joueur: ALICE, tirage: true });
  });

  it('montre cinq écrans : deux questions, le tuyau, la réaction, puis de quoi relire', () => {
    let session = decrocher(sonnerie, Math.random);
    assert.equal(session.appels.length, 1);
    assert.equal(session.appels[0].joueur, ALICE);
    for (let ecran = 0; ecran <= 4; ecran++) {
      assert.deepEqual(session.etape, { phase: 'appel', ecran });
      session = avancerLAppel(session);
    }
    assert.deepEqual(session.etape, { phase: 'recit' });
    assert.deepEqual(relireLeTuyau(session).etape, { phase: 'appel', ecran: 4 });
  });

  it('donne un tuyau vrai, sur deux autres personnes', () => {
    pourChaqueGraine((alea) => {
      const { tuyau } = decrocher(sonnerie, alea).appels[0];
      assert.equal(tuyau.paire.includes(ALICE), false);
      assert.equal(tuyau.memeCamp, sontDuMemeCamp(sonnerie.voleurs, tuyau.paire));
    });
  });

  it('ne reprend jamais une paire déjà donnée ou déjà racontée', () => {
    pourChaqueGraine((alea, graine) => {
      let session = decrocher(commencerLaNuit(lireLesCartes()), alea);
      while (session.etape.phase === 'appel') {
        session = avancerLAppel(session);
      }
      const menti = raconter(session, { paire: [CHLOE, EMMA], memeCamp: true }, alea);
      const suivant = decrocher(faireSonnerChez(menti, BRUNO), mulberry32(graine + 1));
      const { paire } = suivant.appels[1].tuyau;
      assert.equal(memePaire(paire, [CHLOE, EMMA]), false);
      assert.equal(memePaire(paire, session.appels[0].tuyau.paire), false);
    });
  });
});

describe('le récit', () => {
  const recit = tenirLAppel(commencerLaNuit(lireLesCartes()));

  it('s’enregistre tel qu’il est dit, vrai ou faux, sans rien refuser à personne', () => {
    const faux = { paire: [EMMA, BRUNO], memeCamp: false } as const;
    const suite = raconter(recit, faux, Math.random);
    assert.deepEqual(suite.appels[0].recit, { paire: [BRUNO, EMMA], memeCamp: false });
    assert.deepEqual(suite.etape, { phase: 'debat' });
  });

  it('parle de deux autres personnes', () => {
    for (const paire of [
      [ALICE, EMMA],
      [EMMA, EMMA],
      [EMMA, 7],
    ] as const) {
      assert.throws(
        () => raconter(recit, { paire, memeCamp: true }, Math.random),
        erreurDeCode('CHOIX_INVALIDE'),
      );
    }
  });

  it('ne reprend pas deux prénoms déjà racontés', () => {
    const dit = { paire: [BRUNO, EMMA], memeCamp: true } as const;
    const suite = tenirLAppel(faireSonnerChez(direLeTuyau(recit, dit), CHLOE));
    assert.throws(
      () => raconter(suite, { paire: [EMMA, BRUNO], memeCamp: false }, Math.random),
      erreurDeCode('PAIRE_DEJA_SORTIE'),
    );
  });
});

describe('qui décroche ensuite', () => {
  const debat = passerLaNuit([]);

  it('se choisit parmi ceux qui n’ont pas décroché', () => {
    assert.deepEqual(peuventDecrocher(debat), [BRUNO, CHLOE, DAVID, EMMA]);
    const choix = passerALaDesignation(debat);
    assert.deepEqual(designer(choix, DAVID).etape, {
      phase: 'sonnerie',
      joueur: DAVID,
      tirage: false,
    });
    assert.throws(() => designer(choix, ALICE), erreurDeCode('CHOIX_INVALIDE'));
  });

  it('se corrige tant que personne n’a décroché', () => {
    const choisi = faireSonnerChez(debat, DAVID);
    assert.deepEqual(revenirEnArriere(choisi).etape, { phase: 'designation' });
    assert.deepEqual(revenirEnArriere(revenirEnArriere(choisi)).etape, { phase: 'debat' });
  });

  it('le premier tirage au sort, lui, ne se refait pas', () => {
    const premier = commencerLaNuit(lireLesCartes());
    assert.throws(() => revenirEnArriere(premier), erreurDeCode('PHASE_INCORRECTE'));
  });
});

describe('à 4, le dormeur', () => {
  const debut = demarrer(4, [BRUNO, 4]);

  it('peut être cité dans un tuyau, mais ne décroche jamais', () => {
    const debat = passerLaNuit([], debut);
    assert.deepEqual(peuventDecrocher(debat), [BRUNO, CHLOE, DAVID]);
    const cites = new Set<number>();
    pourChaqueGraine((alea) => {
      const { appels } = decrocher(commencerLaNuit(lireLesCartes(debut)), alea);
      appels[0].tuyau.paire.forEach((id) => cites.add(id));
    });
    assert.ok(cites.has(4));
  });
});

describe('à 7, le répondeur', () => {
  it('donne à toute la table un tuyau vrai et neuf, après le deuxième appel', () => {
    const session = passerLaNuit([BRUNO], demarrer(7, [1, 4, 6]));
    assert.deepEqual(session.etape, { phase: 'repondeur' });
    const { repondeur } = session;
    assert.ok(repondeur !== null);
    assert.equal(repondeur.memeCamp, sontDuMemeCamp(session.voleurs, repondeur.paire));
    assert.equal(
      session.appels.some(({ tuyau }) => memePaire(tuyau.paire, repondeur.paire)),
      false,
    );
    assert.deepEqual(passerLeRepondeur(session).etape, { phase: 'debat' });
  });

  /** Après le répondeur, la table désigne un troisième joueur, absent de la paire du répondeur. */
  function sonnerApresLeRepondeur(): SessionNuit {
    const session = passerLeRepondeur(passerLaNuit([BRUNO], demarrer(7, [1, 4, 6])));
    const { repondeur } = session;
    assert.ok(repondeur !== null);
    const troisieme = peuventDecrocher(session).find((id) => !repondeur.paire.includes(id));
    assert.ok(troisieme !== undefined);
    return faireSonnerChez(session, troisieme);
  }

  it('sa paire ne s’annonce plus, même par un voleur', () => {
    const session = tenirLAppel(sonnerApresLeRepondeur());
    const { repondeur } = session;
    assert.ok(repondeur !== null);
    for (const memeCamp of [true, false]) {
      assert.throws(
        () => raconter(session, { paire: repondeur.paire, memeCamp }, () => 0.4),
        erreurDeCode('PAIRE_DEJA_SORTIE'),
      );
    }
  });

  it('un vrai tuyau ne redonne jamais sa paire', () => {
    const sonnerie = sonnerApresLeRepondeur();
    const { repondeur } = sonnerie;
    assert.ok(repondeur !== null);
    pourChaqueGraine((alea) => {
      const { appels } = decrocher(sonnerie, alea);
      assert.equal(memePaire(appels[appels.length - 1].tuyau.paire, repondeur.paire), false);
    });
  });

  it('se tait à 5', () => {
    assert.deepEqual(passerLaNuit([BRUNO]).etape, { phase: 'debat' });
    assert.equal(passerLaNuit([BRUNO, CHLOE, DAVID]).repondeur, null);
  });
});

describe('le nombre d’appels', () => {
  it('à 5, la nuit s’arrête après le quatrième, et quelqu’un a forcément volé', () => {
    assert.deepEqual(passerLaNuit([BRUNO, CHLOE]).etape, { phase: 'debat' });
    const aube = passerLaNuit([CHLOE, DAVID, BRUNO]);
    assert.deepEqual(aube.etape, { phase: 'aube' });
    assert.deepEqual(peuventDecrocher(aube), [EMMA]);
  });

  it('une partie enregistrée avec trois appels se termine avec trois appels', () => {
    const debut = ancienne(demarrer());
    assert.equal(debut.fiches.length, 3);
    assert.deepEqual(passerLaNuit([BRUNO, CHLOE], debut).etape, { phase: 'aube' });
    const fin = finir([BRUNO, CHLOE], [BRUNO], debut);
    assert.deepEqual(fin.etape, { phase: 'fin' });
    assert.equal(rejouer(fin, LISTES, NEUF, () => 0.1).fiches.length, 4, 'la suivante en a quatre');
  });

  it('chacun reçoit un tuyau que la table n’a jamais entendu, quoi que racontent les autres', () => {
    pourChaqueGraine((alea) => {
      for (const nombre of [4, 5, 6, 7, 8]) {
        let session = demarrerSession({ prenoms: prenoms(nombre) }, LISTES, NEUF, alea);
        const { voleurs } = session;
        session = commencerLaNuit(lireLesCartes(session));
        while (session.etape.phase !== 'aube') {
          session = decrocher(session, alea);
          const { joueur, tuyau } = session.appels[session.appels.length - 1];
          assert.equal(tuyau.paire.includes(joueur), false);
          assert.equal(tuyau.memeCamp, sontDuMemeCamp(voleurs, tuyau.paire));
          const racontees = pairesRacontees(session);
          assert.equal(
            racontees.some((paire) => memePaire(paire, tuyau.paire)),
            false,
          );
          while (session.etape.phase === 'appel') {
            session = avancerLAppel(session);
          }
          // Le pire cas : chacun raconte une autre paire que la sienne.
          const sieges = Math.max(nombre, 5);
          const libres = Array.from(
            { length: sieges * sieges },
            (_, i): Paire => [Math.floor(i / sieges), i % sieges],
          ).filter(
            (paire) =>
              paire[0] < paire[1] &&
              !paire.includes(joueur) &&
              ![tuyau.paire, ...racontees].some((dite) => memePaire(dite, paire)),
          );
          const paire = libres[Math.floor(alea() * libres.length)];
          session = raconter(session, { paire, memeCamp: true }, alea);
          if (session.etape.phase === 'repondeur') {
            session = passerLeRepondeur(session);
          }
          if (session.etape.phase === 'debat') {
            session = faireSonnerChez(session, peuventDecrocher(session)[0]);
          }
        }
      }
    });
  });
});

describe('l’aube', () => {
  it('arrive après le dernier appel, puis compte les tableaux', () => {
    const aube = passerLaNuit([BRUNO, CHLOE, DAVID]);
    assert.deepEqual(aube.etape, { phase: 'aube' });
    assert.deepEqual(compterLesTableaux(aube).etape, { phase: 'compte' });
  });

  it('ouvre l’accusation s’il manque un ou deux tableaux', () => {
    assert.deepEqual(passerALAccusation([BRUNO, CHLOE, DAVID]).etape, {
      phase: 'accusation',
      tour: 1,
    });
    assert.deepEqual(passerALAccusation([BRUNO, EMMA, CHLOE]).etape, {
      phase: 'accusation',
      tour: 1,
    });
  });

  it('passe au récit de la nuit quand rien n’a disparu', () => {
    assert.deepEqual(passerApresLeCompte(passerAuCompte([CHLOE, DAVID], demarrerSansVol())).etape, {
      phase: 'nuit',
      appel: 0,
    });
  });
});

describe('l’accusation', () => {
  const choix = passerAuxAccuses(passerALAccusation([BRUNO, EMMA, CHLOE]));

  it('désigne autant de personnes que de tableaux, parmi celles qui ont décroché', () => {
    const suite = accuser(choix, [EMMA, ALICE]);
    assert.deepEqual(suite.accuses, [ALICE, EMMA]);
    assert.deepEqual(suite.etape, { phase: 'nuit', appel: 0 });
    for (const faux of [[EMMA], [EMMA, EMMA], [EMMA, DAVID], [ALICE, BRUNO, EMMA]]) {
      assert.throws(() => accuser(choix, faux), erreurDeCode('CHOIX_INVALIDE'));
    }
  });

  it('se rejoue une fois en cas d’égalité, puis les voleurs s’échappent', () => {
    const second = egaliteALAccusation(choix);
    assert.deepEqual(second.etape, { phase: 'accusation', tour: 2 });
    const fini = egaliteALAccusation(passerAuxAccuses(second));
    assert.equal(fini.accuses, 'egalite');
    assert.deepEqual(fini.etape, { phase: 'nuit', appel: 0 });
  });

  it('laisse revenir au débat sans perdre le tour', () => {
    const second = passerAuxAccuses(egaliteALAccusation(choix));
    assert.deepEqual(revenirEnArriere(second).etape, { phase: 'accusation', tour: 2 });
  });
});

describe('la fin', () => {
  it('raconte chaque appel, puis donne le vainqueur', () => {
    let session = accuser(passerAuxAccuses(passerALAccusation([BRUNO, EMMA, CHLOE])), [
      BRUNO,
      EMMA,
    ]);
    for (const appel of [0, 1, 2, 3]) {
      assert.deepEqual(session.etape, { phase: 'nuit', appel });
      session = poursuivreLeRecit(session);
    }
    assert.deepEqual(session.etape, { phase: 'fin' });
  });

  it('« Rejouer » repart avec les mêmes joueurs', () => {
    const fin = finir([BRUNO, CHLOE, DAVID], [BRUNO]);
    const suivante = rejouer(fin, LISTES, NEUF, () => 0.1);
    assert.deepEqual(suivante.configuration, fin.configuration);
    assert.deepEqual(suivante.etape, { phase: 'cartes', joueur: 0, vu: false });
    assert.deepEqual(suivante.appels, []);
  });
});

describe('une carte oubliée', () => {
  it('se relit à chaque débat, puis la table reprend où elle en était', () => {
    for (const depart of [
      lireLesCartes(),
      passerLaNuit([]),
      passerALAccusation([BRUNO, CHLOE, DAVID]),
    ]) {
      const choix = relireUneCarte(depart);
      assert.deepEqual(choix.etape, { phase: 'relecture', retour: depart.etape, joueur: null });
      const carte = choisirLaCarteARelire(choix, EMMA);
      assert.deepEqual(reprendre(carte).etape, depart.etape);
      assert.deepEqual(reprendre(choix).etape, depart.etape);
      assert.throws(() => choisirLaCarteARelire(choix, 9), erreurDeCode('CHOIX_INVALIDE'));
    }
  });

  it('jamais celle du dormeur', () => {
    const choix = relireUneCarte(lireLesCartes(demarrer(4, [BRUNO, 4])));
    assert.throws(() => choisirLaCarteARelire(choix, 4), erreurDeCode('CHOIX_INVALIDE'));
  });
});

it('aucun geste d’une autre étape n’est accepté', () => {
  const debut = demarrer();
  for (const geste of [
    commencerLaNuit,
    avancerLAppel,
    relireLeTuyau,
    passerALaDesignation,
    passerLeRepondeur,
    compterLesTableaux,
    passerApresLeCompte,
    passerAuxAccuses,
    egaliteALAccusation,
    poursuivreLeRecit,
    relireUneCarte,
    reprendre,
    revenirEnArriere,
  ]) {
    assert.throws(() => geste(debut), erreurDeCode('PHASE_INCORRECTE'), geste.name);
  }
});
