import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, PRENOMS, QUESTIONS } from '../domaine/aides-test';
import {
  annoncerTout,
  auDebat,
  demarrer,
  essayer,
  jouerJusquALaFin,
  jouerLaManche,
  jouerLesEssais,
  lireLesRoles,
  saboteurEn,
  VOTES_DE_L_EXEMPLE,
  voterTous,
} from './aides-test';
import {
  annoncer,
  arreter,
  cEstMoi,
  comparerLesAnnonces,
  continuer,
  corrigerLAnnonce,
  demarrerSession,
  finirLEssai,
  interrompre,
  joueurSuivant,
  partir,
  passerAuVote,
  passerLeTelephone,
  rejouer,
  voirEcart,
  voirRole,
  voter,
} from './session';

describe('demarrerSession', () => {
  it('commence par les rôles, avec une question par essai', () => {
    const session = demarrer();

    assert.deepEqual(session.etape, { phase: 'roles', vu: false });
    assert.equal(session.joueur, 0);
    assert.equal(session.manche, 1);
    assert.equal(new Set(session.questions).size, PRENOMS.length * 3);
  });

  it('peut désigner n’importe quel joueur comme saboteur', () => {
    for (const position of PRENOMS.keys()) {
      assert.equal(demarrer(position).saboteur, position);
    }
  });

  it('refuse une tablée trop petite', () => {
    assert.throws(
      () => demarrerSession({ prenoms: PRENOMS.slice(0, 3) }, QUESTIONS, [], saboteurEn(0)),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
  });
});

describe('les rôles', () => {
  it('se lisent chacun son tour, et ne se passent qu’une fois lus', () => {
    const debut = demarrer();

    assert.throws(() => joueurSuivant(debut), erreurDeCode('SECRET_PAS_VU'));
    const suivant = joueurSuivant(voirRole(debut));
    assert.equal(suivant.joueur, 1);
    assert.deepEqual(suivant.etape, { phase: 'roles', vu: false });
  });

  it('mènent au premier essai après le dernier joueur', () => {
    const session = lireLesRoles();

    assert.equal(session.joueur, 0);
    assert.deepEqual(session.etape, { phase: 'passage' });
  });
});

describe('un essai', () => {
  const parti = partir(cEstMoi(lireLesRoles()), 1_000);

  it('retient l’écart au « Stop » sans rien changer à l’écran, jusqu’à 3 secondes après la cible', () => {
    const arrete = arreter(parti, 1_000 + 9_100);

    assert.deepEqual(arrete.etape, { phase: 'chrono', depart: 1_000, ecart: 2 });
    assert.equal(finirLEssai(arrete, 1_000 + 10_999), arrete);
    const fini = finirLEssai(arrete, 1_000 + 11_000);
    assert.deepEqual(fini.etape, { phase: 'ecart', vu: false });
    assert.equal(fini.ecarts[0], 2);
  });

  it('dure aussi longtemps pour qui ne touche jamais « Stop » : 3 secondes d’écart', () => {
    assert.equal(finirLEssai(parti, 1_000 + 10_999), parti);
    assert.equal(finirLEssai(parti, 1_000 + 11_000).ecarts[0], 6);
  });

  it('ne garde que le premier « Stop »', () => {
    const arrete = arreter(parti, 1_000 + 8_000);

    assert.equal(arreter(arrete, 1_000 + 10_000), arrete);
  });

  it('coupé avant « Stop », recommence sans rien retenir', () => {
    const coupe = interrompre(parti);

    assert.deepEqual(coupe.etape, { phase: 'essai', interrompu: true });
    assert.equal(coupe.ecarts[0], null);
  });

  it('coupé après « Stop », garde son écart : on ne rejoue pas un essai raté', () => {
    const coupe = interrompre(arreter(parti, 1_000 + 5_000));

    assert.deepEqual(coupe.etape, { phase: 'ecart', vu: false });
    assert.equal(coupe.ecarts[0], 6);
  });

  it('ne se coupe pas hors du chrono', () => {
    const session = lireLesRoles();

    assert.equal(interrompre(session), session);
  });

  it('se lit avant de passer le téléphone', () => {
    const joue = essayer(lireLesRoles(), 1);

    assert.throws(() => passerLeTelephone(joue), erreurDeCode('SECRET_PAS_VU'));
    const suivant = passerLeTelephone(voirEcart(joue));
    assert.equal(suivant.joueur, 1);
    assert.deepEqual(suivant.etape, { phase: 'passage' });
  });
});

describe('les annonces', () => {
  const liste = jouerLesEssais(lireLesRoles(), [1, 1, 6, 2, 2]);

  it('suivent une manche où un grain de sable a été posé', () => {
    assert.deepEqual(liste.etape, { phase: 'annonces' });
    assert.equal(liste.joueur, 0);
    assert.deepEqual(liste.annonces, [null, null, null, null, null]);
  });

  it('acceptent un mensonge, mais seulement un écart de la liste', () => {
    assert.deepEqual(annoncer(liste, 6).annonces, [6, null, null, null, null]);
    assert.throws(() => annoncer(liste, 3), erreurDeCode('ANNONCE_INVALIDE'));
  });

  it('se corrigent, la dernière d’abord', () => {
    const deux = annoncer(annoncer(liste, 1), 1);
    const corrigee = corrigerLAnnonce(deux);

    assert.equal(corrigee.joueur, 1);
    assert.deepEqual(corrigee.annonces, [1, null, null, null, null]);
    assert.equal(corrigerLAnnonce(liste), liste);
  });

  it('se comparent à la liste quand tout le monde a parlé, pas avant', () => {
    assert.throws(() => comparerLesAnnonces(liste), erreurDeCode('ANNONCES_INCOMPLETES'));
    const comparees = annoncerTout(liste, [1, 1, 1, 2, 2]);

    assert.deepEqual(comparees.etape, { phase: 'bilan' });
    assert.deepEqual(comparees.manchesJouees, [
      { ecarts: [1, 1, 6, 2, 2], annonces: [1, 1, 1, 2, 2] },
    ]);
  });

  it('restent corrigeables une fois toutes données, et n’en acceptent pas une de plus', () => {
    const toutes = [1, 1, 1, 2, 2].reduce(annoncer, liste);

    assert.throws(() => annoncer(toutes, 1), erreurDeCode('ANNONCE_INVALIDE'));
    assert.deepEqual(corrigerLAnnonce(toutes).annonces, [1, 1, 1, 2, null]);
    assert.equal(corrigerLAnnonce(toutes).joueur, 4);
  });

  it('commencent par un autre joueur à chaque manche', () => {
    const deuxieme = jouerLesEssais(
      continuer(annoncerTout(liste, [1, 1, 1, 2, 2])),
      [0, 0, 6, 0, 0],
    );
    assert.equal(deuxieme.joueur, 1);

    const troisieme = jouerLesEssais(
      continuer(annoncerTout(deuxieme, [0, 0, 0, 0, 0])),
      [0, 0, 6, 0, 0],
    );
    assert.equal(troisieme.joueur, 2);
  });
});

describe('une manche propre', () => {
  const propre = jouerLesEssais(lireLesRoles(), [1, 1, 3, 2, 2]);

  it('se passe d’annonces', () => {
    assert.deepEqual(propre.etape, { phase: 'bilan' });
    assert.deepEqual(propre.manchesJouees, [{ ecarts: [1, 1, 3, 2, 2], annonces: null }]);
  });

  it('mène à la manche suivante, puis la deuxième fait gagner la table sans vote', () => {
    const suite = continuer(propre);
    assert.equal(suite.manche, 2);
    assert.deepEqual(suite.etape, { phase: 'passage' });
    assert.deepEqual(suite.ecarts, [null, null, null, null, null]);

    const fin = continuer(jouerLesEssais(suite, [0, 0, 0, 0, 0]));
    assert.deepEqual(fin.etape, { phase: 'fin' });
    assert.deepEqual(fin.votes, []);
  });

  it('peut compléter une première manche propre à la troisième manche', () => {
    const deuxieme = jouerLaManche(continuer(propre), [0, 0, 6, 0, 0]);
    const fin = continuer(jouerLesEssais(continuer(deuxieme), [0, 0, 0, 0, 0]));

    assert.deepEqual(fin.etape, { phase: 'fin' });
  });
});

describe('le débat et le vote', () => {
  it('suivent la troisième manche', () => {
    const debat = auDebat();

    assert.deepEqual(debat.etape, { phase: 'debat' });
    assert.equal(debat.manchesJouees.length, 3);
    const vote = passerAuVote(debat);
    assert.deepEqual(vote.etape, { phase: 'vote' });
    assert.equal(vote.joueur, 0);
  });

  it('refusent un vote contre soi-même ou contre un inconnu', () => {
    const vote = passerAuVote(auDebat());

    for (const suspect of [0, -1, 5, 1.5]) {
      assert.throws(() => voter(vote, suspect), erreurDeCode('SUSPECT_INVALIDE'));
    }
  });

  it('finissent la partie après le dernier vote', () => {
    const fin = voterTous(passerAuVote(auDebat()), VOTES_DE_L_EXEMPLE);

    assert.deepEqual(fin.votes, VOTES_DE_L_EXEMPLE);
    assert.deepEqual(fin.etape, { phase: 'fin' });
  });
});

describe('rejouer', () => {
  it('repart avec les mêmes joueurs, un nouveau saboteur et de nouvelles questions', () => {
    const fin = jouerJusquALaFin();
    const suite = rejouer(fin, QUESTIONS, fin.questions, saboteurEn(4));

    assert.deepEqual(suite.configuration, fin.configuration);
    assert.equal(suite.saboteur, 4);
    assert.deepEqual(suite.manchesJouees, []);
    assert.equal(
      suite.questions.some((question) => fin.questions.includes(question)),
      false,
    );
    assert.deepEqual(suite.etape, { phase: 'roles', vu: false });
  });
});

describe('les gestes hors de leur étape', () => {
  it('sont refusés', () => {
    const roles = demarrer();
    const hors = [
      cEstMoi,
      passerLeTelephone,
      comparerLesAnnonces,
      continuer,
      passerAuVote,
      voirEcart,
    ];
    for (const geste of hors) {
      assert.throws(() => geste(roles), erreurDeCode('PHASE_INCORRECTE'), geste.name);
    }
    assert.throws(() => partir(roles, 0), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => rejouer(roles, QUESTIONS, [], () => 0), erreurDeCode('PHASE_INCORRECTE'));
  });
});
