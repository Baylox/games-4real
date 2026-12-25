import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  configuration,
  erreurDeCode,
  figer,
  horlogeFigee,
  mulberry32,
  pourChaqueGraine,
  prenoms,
  THEMES,
} from '../domaine/aides-test';
import { MANCHES_POSSIBLES } from '../domaine/configuration';
import {
  allumer,
  DEBUT,
  demarrer,
  exploser,
  heureExplosion,
  jouerJusquALaFin,
  montrer,
  PLUS_TARD,
  suivante,
} from './aides-test';
import {
  demiTourAnnonce,
  departageEnCours,
  enTeteDeLaPartie,
  joueurAVenir,
  joueurEnCours,
  joueursEnLice,
  mancheExplosive,
  resultatDeLaManche,
  resultatDeLaPartie,
  themeDeLaManche,
} from './lecture';
import {
  actualiser,
  allumerLaMeche,
  demarrerSession,
  mancheSuivante,
  montrerLeTheme,
  mettreLaMecheEnPause,
  passerLeTelephone,
  reprendreLaMeche,
  rejouer,
} from './session';
import type { SessionBombe } from './types';
import { estSessionBombe } from './validation';

const PHASE_INCORRECTE = erreurDeCode('PHASE_INCORRECTE');

/** Passe le téléphone un peu après le dernier geste, donc sans double toucher, bien avant l'explosion. */
function passer(session: SessionBombe): SessionBombe {
  return figer(passerLeTelephone(session, mulberry32(5), horlogeFigee(session.dernierGeste + 600)));
}

describe('demarrerSession', () => {
  it('commence à la première manche, par le passage du téléphone au premier joueur', () => {
    pourChaqueGraine((alea) => {
      const session = demarrer({}, alea);

      assert.equal(session.manche, 1);
      assert.deepEqual(session.etape, { phase: 'passage' });
      assert.deepEqual(joueurEnCours(session), { id: 0, prenom: 'Alice' });
      assert.deepEqual(session.explosions, []);
    });
  });

  it('tire un thème de la liste et l’ajoute à l’historique', () => {
    pourChaqueGraine((alea) => {
      const session = demarrer({}, alea, [THEMES[0]]);

      assert.ok(THEMES.includes(session.theme));
      assert.notEqual(session.theme, THEMES[0]);
      assert.deepEqual(session.themesJoues, [THEMES[0], session.theme]);
    });
  });

  it('garde une copie de la configuration', () => {
    const origine = configuration();
    const session = demarrerSession(origine, THEMES, [], mulberry32(1), horlogeFigee(DEBUT));

    assert.deepEqual(session.configuration, origine);
    assert.notEqual(session.configuration.prenoms, origine.prenoms);
  });

  it('refuse une configuration invalide', () => {
    assert.throws(
      () =>
        demarrerSession(
          configuration({ prenoms: prenoms(2) }),
          THEMES,
          [],
          mulberry32(1),
          horlogeFigee(DEBUT),
        ),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
  });

  it('donne une session valide et sérialisable', () => {
    pourChaqueGraine((alea) => {
      const session = demarrer({}, alea);

      assert.equal(estSessionBombe(session), true);
      assert.deepEqual(JSON.parse(JSON.stringify(session)), session);
    });
  });
});

describe('allumerLaMeche', () => {
  it('garde dans la session l’heure de l’explosion, entre 20 et 60 secondes plus tard', () => {
    pourChaqueGraine((alea, graine) => {
      const lecture = montrer(demarrer());
      const allumage = lecture.dernierGeste + PLUS_TARD;
      const session = allumerLaMeche(lecture, alea, horlogeFigee(allumage));

      assert.equal(session.etape.phase, 'meche');
      const duree = heureExplosion(session) - allumage;
      assert.ok(duree >= 20_000 && duree <= 60_000, `graine ${graine} : ${duree}`);
    });
  });

  it('tire la mèche courte entre 10 et 30 secondes quand la partie l’a choisie', () => {
    pourChaqueGraine((alea, graine) => {
      const lecture = montrer(demarrer({ meche: 'courte' }));
      const allumage = lecture.dernierGeste + PLUS_TARD;
      const session = allumerLaMeche(lecture, alea, horlogeFigee(allumage));

      const duree = heureExplosion(session) - allumage;
      assert.ok(duree >= 10_000 && duree <= 30_000, `graine ${graine} : ${duree}`);
    });
  });

  it('tire la mèche normale pour une session enregistrée avant le choix de la mèche', () => {
    const durees: number[] = [];
    pourChaqueGraine((alea) => {
      const lecture = montrer(demarrer());
      assert.equal(lecture.configuration.meche, undefined);
      const allumage = lecture.dernierGeste + PLUS_TARD;
      durees.push(heureExplosion(allumerLaMeche(lecture, alea, horlogeFigee(allumage))) - allumage);
    });
    assert.ok(durees.every((duree) => duree >= 20_000 && duree <= 60_000));
    assert.ok(durees.some((duree) => duree > 30_000));
  });

  it('ne change ni de joueur, ni de manche, ni de thème', () => {
    const passage = demarrer();
    const session = allumer(passage);

    assert.equal(session.joueur, passage.joueur);
    assert.equal(session.manche, passage.manche);
    assert.equal(session.theme, passage.theme);
  });

  it('ne se fait que depuis l’écran où le thème se lit', () => {
    const passage = demarrer();
    const meche = allumer(demarrer());
    const explosion = exploser(meche);
    const fin = jouerJusquALaFin(demarrer());

    for (const session of [passage, meche, explosion, fin]) {
      assert.throws(
        () => allumerLaMeche(session, mulberry32(1), horlogeFigee(DEBUT + 60_000)),
        PHASE_INCORRECTE,
      );
    }
  });

  it('ignore un toucher trop rapproché de « Voir le thème »', () => {
    const lecture = montrer(demarrer());
    const { dernierGeste } = lecture;

    for (const ecart of [0, 100, 499]) {
      assert.equal(
        allumerLaMeche(lecture, mulberry32(1), horlogeFigee(dernierGeste + ecart)),
        lecture,
        String(ecart),
      );
    }
    assert.equal(
      allumerLaMeche(lecture, mulberry32(1), horlogeFigee(dernierGeste + 500)).etape.phase,
      'meche',
    );
  });

  it('laisse lire le thème aussi longtemps qu’on veut : rien ne brûle avant l’allumage', () => {
    const lecture = montrer(demarrer());
    const uneHeurePlusTard = horlogeFigee(lecture.dernierGeste + 3_600_000);

    assert.equal(actualiser(lecture, uneHeurePlusTard), lecture);
    const session = allumerLaMeche(lecture, mulberry32(1), uneHeurePlusTard);
    assert.ok(heureExplosion(session) >= lecture.dernierGeste + 3_600_000 + 20_000);
  });
});

describe('montrerLeTheme', () => {
  it('montre le thème sans allumer la mèche, sans changer de joueur ni de manche', () => {
    const passage = demarrer();
    const lecture = montrer(passage);

    assert.deepEqual(lecture.etape, { phase: 'theme' });
    assert.equal(lecture.theme, passage.theme);
    assert.equal(lecture.joueur, passage.joueur);
    assert.equal(lecture.manche, passage.manche);
  });

  it('ignore un toucher trop rapproché de « Lancer la partie »', () => {
    const passage = demarrer();
    assert.equal(montrerLeTheme(passage, horlogeFigee(DEBUT + 499)), passage);
    assert.equal(montrerLeTheme(passage, horlogeFigee(DEBUT + 500)).etape.phase, 'theme');
  });

  it('ne se fait que depuis l’écran de passage', () => {
    for (const session of [montrer(demarrer()), allumer(demarrer())]) {
      assert.throws(() => montrerLeTheme(session, horlogeFigee(DEBUT + 60_000)), PHASE_INCORRECTE);
    }
  });
});

describe('themeDeLaManche', () => {
  it('ne donne pas le thème pendant que le téléphone change de mains, puis à lire et sous la mèche', () => {
    const passage = demarrer();

    assert.throws(() => themeDeLaManche(passage), PHASE_INCORRECTE);
    assert.equal(themeDeLaManche(montrer(passage)), passage.theme);
    assert.equal(themeDeLaManche(allumer(passage)), passage.theme);
  });
});

describe('passerLeTelephone', () => {
  it('passe au joueur présent suivant, dans l’ordre de la tablée', () => {
    let session = allumer(demarrer({ prenoms: prenoms(4) }));

    const tenants: string[] = [];
    for (let passage = 0; passage < 6; passage++) {
      tenants.push(joueurEnCours(session).prenom);
      session = passer(session);
    }

    assert.deepEqual(tenants, ['Alice', 'Bruno', 'Chloé', 'David', 'Alice', 'Bruno']);
  });

  it('ne touche pas à l’heure de l’explosion : passer ne rallonge pas la mèche', () => {
    const meche = allumer(demarrer());
    const apres = passer(meche);

    assert.equal(heureExplosion(apres), heureExplosion(meche));
    assert.equal(apres.manche, meche.manche);
    assert.equal(apres.theme, meche.theme);
  });

  it('ignore un second toucher dans la même demi-seconde', () => {
    const meche = allumer(demarrer());
    const premier = meche.dernierGeste + 1_000;
    const passe = figer(passerLeTelephone(meche, mulberry32(5), horlogeFigee(premier)));
    assert.equal(joueurEnCours(passe).prenom, 'Bruno');

    for (const ecart of [0, 50, 499]) {
      assert.equal(
        passerLeTelephone(passe, mulberry32(5), horlogeFigee(premier + ecart)),
        passe,
        String(ecart),
      );
    }
    const ensuite = passerLeTelephone(passe, mulberry32(5), horlogeFigee(premier + 500));
    assert.equal(joueurEnCours(ensuite).prenom, 'Chloé');
  });

  it('ignore un toucher trop rapproché de « Allumer la mèche »', () => {
    const meche = allumer(demarrer());

    assert.equal(
      passerLeTelephone(meche, mulberry32(5), horlogeFigee(meche.dernierGeste + 499)),
      meche,
    );
    assert.equal(
      joueurEnCours(passerLeTelephone(meche, mulberry32(5), horlogeFigee(meche.dernierGeste + 500)))
        .prenom,
      'Bruno',
    );
  });

  it('arrive trop tard si l’heure est passée : la bombe explose dans les mains du joueur en cours', () => {
    const meche = allumer(demarrer());
    const session = passerLeTelephone(meche, mulberry32(5), horlogeFigee(heureExplosion(meche)));

    assert.equal(session.etape.phase, 'explosion');
    assert.equal(resultatDeLaManche(session).perdant.prenom, 'Alice');
  });

  it('ne se fait que mèche allumée', () => {
    const passage = demarrer();
    const explosion = exploser(allumer(passage));
    const fin = jouerJusquALaFin(demarrer());

    for (const session of [passage, explosion, fin]) {
      assert.throws(
        () => passerLeTelephone(session, mulberry32(5), horlogeFigee(DEBUT + 60_000)),
        PHASE_INCORRECTE,
      );
    }
  });
});

describe('actualiser', () => {
  it('ne change rien tant que l’heure de l’explosion n’est pas passée', () => {
    const meche = allumer(demarrer());

    assert.equal(actualiser(meche, horlogeFigee(meche.dernierGeste)), meche);
    assert.equal(actualiser(meche, horlogeFigee(heureExplosion(meche) - 1)), meche);
  });

  it('fait exploser la bombe à l’heure dite, dans les mains du joueur en cours', () => {
    const meche = passer(passer(allumer(demarrer())));
    const session = actualiser(meche, horlogeFigee(heureExplosion(meche)));

    assert.deepEqual(session.etape, { phase: 'explosion' });
    assert.deepEqual(session.explosions, [2]);
    assert.equal(resultatDeLaManche(session).perdant.prenom, 'Chloé');
  });

  it('relit une session enregistrée : heure passée pendant le rechargement, la bombe a explosé', () => {
    const meche = passer(allumer(demarrer()));
    const relue = JSON.parse(JSON.stringify(meche)) as SessionBombe;
    assert.equal(estSessionBombe(relue), true);

    const session = actualiser(relue, horlogeFigee(heureExplosion(meche) + 3_600_000));

    assert.equal(session.etape.phase, 'explosion');
    assert.equal(resultatDeLaManche(session).perdant.prenom, 'Bruno');
  });

  it('relit une session enregistrée : heure pas encore passée, la manche reprend telle quelle', () => {
    const meche = passer(allumer(demarrer()));
    const relue = JSON.parse(JSON.stringify(meche)) as SessionBombe;

    const session = actualiser(relue, horlogeFigee(heureExplosion(meche) - 1));

    assert.deepEqual(session, meche);
    assert.equal(themeDeLaManche(session), meche.theme);
    assert.equal(joueurEnCours(session).prenom, 'Bruno');
  });

  it('laisse telles quelles les autres phases', () => {
    const passage = demarrer();
    const explosion = exploser(allumer(passage));
    const fin = jouerJusquALaFin(demarrer());

    for (const session of [passage, explosion, fin]) {
      assert.equal(actualiser(session, horlogeFigee(DEBUT + 3_600_000)), session);
    }
  });

  it('retient l’heure du constat : le toucher qui suit de trop près est ignoré', () => {
    const meche = allumer(demarrer());
    const constat = heureExplosion(meche) + 120;
    const explosion = figer(actualiser(meche, horlogeFigee(constat)));

    assert.equal(
      mancheSuivante(explosion, THEMES, mulberry32(1), horlogeFigee(constat + 499)),
      explosion,
    );
    assert.equal(
      mancheSuivante(explosion, THEMES, mulberry32(1), horlogeFigee(constat + 500)).etape.phase,
      'passage',
    );
  });
});

describe('mèche en pause quand l’écran est quitté', () => {
  /** Mèche allumée, téléphone passé à Bruno ; l'écran est quitté 1 seconde plus tard. */
  const meche = passer(allumer(demarrer()));
  const depart = meche.dernierGeste + 1_000;
  const restant = heureExplosion(meche) - depart;
  const enPause = figer(mettreLaMecheEnPause(meche, horlogeFigee(depart)));

  it('retient le temps qui restait, sans changer de joueur, de manche ni de thème', () => {
    assert.deepEqual(enPause.etape, {
      phase: 'meche',
      heureExplosion: heureExplosion(meche),
      tempsRestant: restant,
    });
    assert.equal(joueurEnCours(enPause).prenom, 'Bruno');
    assert.equal(enPause.manche, meche.manche);
    assert.equal(themeDeLaManche(enPause), meche.theme);
    assert.deepEqual(enPause.explosions, []);
  });

  it('n’explose pas tant qu’elle est en pause, même longtemps après l’heure prévue', () => {
    assert.equal(actualiser(enPause, horlogeFigee(heureExplosion(meche) + 3_600_000)), enPause);
  });

  it('ignore « Passé ! » tant qu’elle est en pause', () => {
    assert.equal(passerLeTelephone(enPause, mulberry32(5), horlogeFigee(depart + 600)), enPause);
  });

  it('reprend au retour avec le temps qui restait, quelle que soit la durée de l’absence', () => {
    const retour = depart + 3_600_000;
    const reprise = figer(reprendreLaMeche(enPause, horlogeFigee(retour)));

    assert.deepEqual(reprise.etape, { phase: 'meche', heureExplosion: retour + restant });
    assert.equal(joueurEnCours(reprise).prenom, 'Bruno');
    assert.equal(actualiser(reprise, horlogeFigee(retour + restant - 1)), reprise);
    const explosion = actualiser(reprise, horlogeFigee(retour + restant));
    assert.equal(explosion.etape.phase, 'explosion');
    assert.equal(resultatDeLaManche(explosion).perdant.prenom, 'Bruno');
  });

  it('ignore un toucher trop rapproché du retour à l’écran', () => {
    const retour = depart + 60_000;
    const reprise = reprendreLaMeche(enPause, horlogeFigee(retour));

    assert.equal(reprise.dernierGeste, retour);
    assert.equal(passerLeTelephone(reprise, mulberry32(5), horlogeFigee(retour + 100)), reprise);
  });

  it('se relit telle quelle après un rechargement, en pause comme reprise', () => {
    const relue = JSON.parse(JSON.stringify(enPause)) as SessionBombe;
    assert.equal(estSessionBombe(relue), true);
    assert.deepEqual(relue, enPause);
    const reprise = reprendreLaMeche(relue, horlogeFigee(depart + 3_600_000));
    assert.equal(estSessionBombe(JSON.parse(JSON.stringify(reprise))), true);
  });

  it('constate l’explosion si l’heure était déjà passée quand l’écran a été quitté', () => {
    const session = mettreLaMecheEnPause(meche, horlogeFigee(heureExplosion(meche)));

    assert.equal(session.etape.phase, 'explosion');
    assert.equal(resultatDeLaManche(session).perdant.prenom, 'Bruno');
  });

  it('ne remet pas en pause une mèche déjà en pause : le temps restant ne bouge pas', () => {
    assert.equal(mettreLaMecheEnPause(enPause, horlogeFigee(depart + 10_000)), enPause);
  });

  it('ne reprend pas une mèche qui n’est pas en pause', () => {
    assert.equal(reprendreLaMeche(meche, horlogeFigee(depart)), meche);
  });

  it('laisse telles quelles les autres phases', () => {
    const passage = demarrer();
    const explosion = exploser(allumer(passage));
    const fin = jouerJusquALaFin(demarrer());
    for (const session of [passage, explosion, fin]) {
      assert.equal(mettreLaMecheEnPause(session, horlogeFigee(DEBUT + 1)), session);
      assert.equal(reprendreLaMeche(session, horlogeFigee(DEBUT + 1)), session);
    }
  });
});

describe('resultatDeLaManche', () => {
  it('donne 1 point à tous les joueurs sauf à celui qui tenait le téléphone', () => {
    const explosion = exploser(passer(allumer(demarrer({ prenoms: prenoms(4) }))));
    const resultat = resultatDeLaManche(explosion);

    assert.deepEqual(resultat.perdant, { id: 1, prenom: 'Bruno' });
    assert.deepEqual(
      resultat.gagnants.map((joueur) => joueur.prenom),
      ['Alice', 'Chloé', 'David'],
    );
    assert.equal(resultat.points, 1);
  });

  it('dit si c’était la dernière manche', () => {
    // Alice, puis Bruno, puis Chloé : David finit seul en tête.
    const manche1 = exploser(allumer(demarrer({ manches: 3 })));
    const manche2 = exploser(passer(allumer(suivante(manche1))));
    const manche3 = exploser(passer(allumer(suivante(manche2))));

    assert.deepEqual(
      [manche1, manche2, manche3].map((session) => resultatDeLaManche(session).derniere),
      [false, false, true],
    );
  });

  it('ne dit pas que c’était la dernière manche tant qu’il en reste une, même avec un seul joueur en tête', () => {
    // À trois, en trois manches : Alice, puis Bruno. Chloé est seule en tête avant la dernière.
    const manche1 = exploser(allumer(demarrer({ prenoms: prenoms(3), manches: 3 })));
    const manche2 = exploser(passer(allumer(suivante(manche1))));

    assert.deepEqual(
      [manche1, manche2].map((session) => resultatDeLaManche(session).perdant.prenom),
      ['Alice', 'Bruno'],
    );
    assert.deepEqual(enTeteDeLaPartie(manche2), [2]);
    assert.equal(resultatDeLaManche(manche2).derniere, false);
  });

  it('ne dit pas que c’était la dernière manche quand des ex æquo vont se départager', () => {
    let session = demarrer({ manches: 3 });
    for (let manche = 1; manche < 3; manche++) {
      session = suivante(exploser(allumer(session)));
    }

    assert.equal(resultatDeLaManche(exploser(allumer(session))).derniere, false);
  });

  it('ne se lit que sur l’écran de l’explosion', () => {
    assert.throws(() => resultatDeLaManche(demarrer()), PHASE_INCORRECTE);
    assert.throws(() => resultatDeLaManche(allumer(demarrer())), PHASE_INCORRECTE);
  });
});

describe('dernière manche explosive', () => {
  const TROIS_MANCHES = { prenoms: prenoms(3), manches: 3 } as const;

  /** L'exemple des règles : Bruno saute à la manche 1, Alice à la 2, Chloé à la dernière. */
  function exempleDesRegles(derniereMancheExplosive?: boolean) {
    const surcharge =
      derniereMancheExplosive === undefined
        ? TROIS_MANCHES
        : { ...TROIS_MANCHES, derniereMancheExplosive };
    const manche1 = exploser(passer(allumer(demarrer(surcharge))));
    const manche2 = exploser(passer(passer(allumer(suivante(manche1)))));
    const manche3 = exploser(passer(passer(allumer(suivante(manche2)))));
    // Les ex æquo se départagent ensuite : les points ne bougent plus.
    return { manche1, manche2, manche3, fin: jouerJusquALaFin(suivante(manche3)) };
  }

  it('annonce la dernière manche, et elle seule, quand l’option est cochée', () => {
    const { manche1, manche2 } = exempleDesRegles(true);

    assert.equal(
      mancheExplosive(demarrer({ ...TROIS_MANCHES, derniereMancheExplosive: true })),
      false,
    );
    assert.equal(mancheExplosive(suivante(manche1)), false);
    assert.equal(mancheExplosive(suivante(manche2)), true);
    assert.equal(mancheExplosive(allumer(suivante(manche2))), true);
  });

  it('n’annonce rien sans l’option', () => {
    const { manche2 } = exempleDesRegles(false);

    assert.equal(mancheExplosive(suivante(manche2)), false);
    assert.equal(mancheExplosive(suivante(exempleDesRegles().manche2)), false);
  });

  it('donne 2 points à chaque épargné de la dernière manche, 1 aux autres manches', () => {
    const { manche1, manche2, manche3 } = exempleDesRegles(true);

    assert.equal(resultatDeLaManche(manche1).points, 1);
    assert.equal(resultatDeLaManche(manche2).points, 1);
    assert.equal(resultatDeLaManche(manche3).perdant.prenom, 'Chloé');
    assert.equal(resultatDeLaManche(manche3).points, 2);
  });

  it('suit l’exemple des règles jusqu’au bout : Alice 3, Bruno 3, Chloé 2', () => {
    assert.deepEqual(
      resultatDeLaPartie(exempleDesRegles(true).fin).joueurs.map((joueur) => joueur.points),
      [3, 3, 2],
    );
    assert.deepEqual(
      resultatDeLaPartie(exempleDesRegles(false).fin).joueurs.map((joueur) => joueur.points),
      [2, 2, 2],
    );
  });

  it('reprend une partie enregistrée avant l’option sans dernière manche explosive', () => {
    const { manche3, fin } = exempleDesRegles();

    assert.equal('derniereMancheExplosive' in manche3.configuration, false);
    assert.equal(resultatDeLaManche(manche3).points, 1);
    assert.deepEqual(
      resultatDeLaPartie(fin).joueurs.map((joueur) => joueur.points),
      [2, 2, 2],
    );
  });

  it('garde l’option pour « Rejouer »', () => {
    const fin = jouerJusquALaFin(demarrer({ ...TROIS_MANCHES, derniereMancheExplosive: true }));
    const nouvelle = rejouer(
      fin,
      THEMES,
      mulberry32(9),
      horlogeFigee(fin.dernierGeste + PLUS_TARD),
    );

    assert.equal(nouvelle.configuration.derniereMancheExplosive, true);
  });
});

describe('demi-tour', () => {
  /** Hasard qui rend les valeurs données, dans l'ordre, puis la dernière indéfiniment. */
  function tirages(...valeurs: number[]): () => number {
    let rang = 0;
    return () => valeurs[Math.min(rang++, valeurs.length - 1)];
  }

  function passerAvec(session: SessionBombe, alea: () => number): SessionBombe {
    return figer(passerLeTelephone(session, alea, horlogeFigee(session.dernierGeste + 600)));
  }

  it('suit l’exemple des règles : Bruno rend le téléphone à Alice, puis le sens reste inversé', () => {
    const alea = tirages(0.1, 0.5);
    let session = allumer(demarrer({ prenoms: prenoms(4), demiTour: true }));
    assert.equal(joueurAVenir(session).prenom, 'Bruno');

    session = passerAvec(session, alea);
    assert.equal(joueurEnCours(session).prenom, 'Bruno');
    assert.equal(demiTourAnnonce(session), true);
    assert.equal(joueurAVenir(session).prenom, 'Alice');

    session = passerAvec(session, alea);
    assert.equal(joueurEnCours(session).prenom, 'Alice');
    assert.equal(demiTourAnnonce(session), false);
    assert.equal(joueurAVenir(session).prenom, 'David');

    session = passerAvec(session, alea);
    assert.equal(joueurEnCours(session).prenom, 'David');
    assert.equal(joueurAVenir(session).prenom, 'Chloé');
  });

  it('inverse de nouveau le sens au demi-tour suivant', () => {
    const alea = tirages(0, 0);
    let session = allumer(demarrer({ prenoms: prenoms(4), demiTour: true }));

    const tenants: string[] = [];
    for (let passage = 0; passage < 4; passage++) {
      session = passerAvec(session, alea);
      tenants.push(joueurEnCours(session).prenom);
      assert.equal(demiTourAnnonce(session), true);
    }

    assert.deepEqual(tenants, ['Bruno', 'Alice', 'Bruno', 'Alice']);
  });

  it('garde le sens de la tablée quand le tirage ne tombe pas sous le seuil', () => {
    const alea = tirages(0.2, 0.9);
    let session = allumer(demarrer({ prenoms: prenoms(4), demiTour: true }));

    const tenants: string[] = [];
    for (let passage = 0; passage < 5; passage++) {
      session = passerAvec(session, alea);
      tenants.push(joueurEnCours(session).prenom);
      assert.equal(demiTourAnnonce(session), false);
    }

    assert.deepEqual(tenants, ['Bruno', 'Chloé', 'David', 'Alice', 'Bruno']);
  });

  it('ne fait jamais demi-tour sans l’option, et ne tire rien au hasard', () => {
    const jamais = () => {
      throw new Error('Aucun tirage sans l’option');
    };
    let session = allumer(demarrer({ prenoms: prenoms(4) }));

    const tenants: string[] = [];
    for (let passage = 0; passage < 5; passage++) {
      session = passerAvec(session, jamais);
      tenants.push(joueurEnCours(session).prenom);
      assert.equal(demiTourAnnonce(session), false);
    }

    assert.deepEqual(tenants, ['Bruno', 'Chloé', 'David', 'Alice', 'Bruno']);
  });

  it('garde le sens dans la session : après un rechargement, la manche reprend dans le bon sens', () => {
    const session = passerAvec(
      allumer(demarrer({ prenoms: prenoms(4), demiTour: true })),
      tirages(0),
    );
    const relue = JSON.parse(JSON.stringify(session)) as SessionBombe;

    assert.equal(estSessionBombe(relue), true);
    assert.equal(demiTourAnnonce(relue), true);
    assert.equal(joueurAVenir(relue).prenom, 'Alice');
    assert.equal(joueurEnCours(passerAvec(relue, tirages(0.9))).prenom, 'Alice');
  });

  it('repart dans le sens de la tablée à chaque nouvelle manche', () => {
    const meche = passerAvec(
      allumer(demarrer({ prenoms: prenoms(4), demiTour: true })),
      tirages(0),
    );
    const manche2 = suivante(exploser(meche));

    assert.equal(joueurEnCours(manche2).prenom, 'Bruno');
    assert.equal(demiTourAnnonce(manche2), false);
    assert.equal(joueurAVenir(manche2).prenom, 'Chloé');
    assert.equal(joueurAVenir(allumer(manche2)).prenom, 'Chloé');
  });

  it('relit une partie enregistrée avant l’option dans le sens de la tablée', () => {
    const meche = passer(allumer(demarrer({ prenoms: prenoms(4) })));
    const ancienne = JSON.parse(JSON.stringify(meche)) as Record<string, unknown>;
    delete ancienne['sens'];
    delete ancienne['demiTour'];
    assert.equal(estSessionBombe(ancienne), true);

    const relue = ancienne as unknown as SessionBombe;
    assert.equal(demiTourAnnonce(relue), false);
    assert.equal(joueurAVenir(relue).prenom, 'Chloé');
    assert.equal(joueurEnCours(passer(relue)).prenom, 'Chloé');
  });

  it('ne change pas les points', () => {
    const meche = passerAvec(
      allumer(demarrer({ prenoms: prenoms(4), demiTour: true })),
      tirages(0),
    );
    const resultat = resultatDeLaManche(exploser(meche));

    assert.equal(resultat.perdant.prenom, 'Bruno');
    assert.equal(resultat.points, 1);
  });
});

describe('mancheSuivante', () => {
  it('fait commencer la manche suivante par celui qui vient de perdre', () => {
    const explosion = exploser(passer(passer(allumer(demarrer()))));
    const session = suivante(explosion);

    assert.deepEqual(session.etape, { phase: 'passage' });
    assert.equal(session.manche, 2);
    assert.equal(joueurEnCours(session).prenom, 'Chloé');
  });

  it('tire un nouveau thème, jamais joué tant qu’il en reste', () => {
    pourChaqueGraine((alea, graine) => {
      let session = demarrer({ manches: 5 }, alea);
      const themes = [session.theme];
      while (session.manche < 5) {
        session = suivante(exploser(allumer(session, alea)), alea);
        themes.push(session.theme);
      }

      assert.equal(new Set(themes).size, 5, `graine ${graine}`);
      assert.deepEqual(session.themesJoues, themes);
    });
  });

  it('joue le nombre de manches choisi avant tout départage', () => {
    for (const manches of MANCHES_POSSIBLES) {
      let session = demarrer({ manches });
      let explosions = 0;
      while (session.etape.phase !== 'fin' && !departageEnCours(session)) {
        session = suivante(exploser(allumer(session)));
        explosions++;
      }

      assert.equal(explosions, manches);
      assert.equal(session.manche, manches);
      assert.equal(session.explosions.length, manches);
    }
  });

  it('ne tire pas de thème pour rien après la dernière manche', () => {
    // Alice, puis Bruno, puis Chloé : David finit seul en tête, sans départage.
    const manche1 = exploser(allumer(demarrer({ manches: 3 })));
    const manche2 = exploser(passer(allumer(suivante(manche1))));
    const derniere = exploser(passer(allumer(suivante(manche2))));
    const fin = suivante(derniere);

    assert.equal(fin.etape.phase, 'fin');
    assert.deepEqual(fin.themesJoues, derniere.themesJoues);
  });

  it('ne se fait que depuis l’écran de l’explosion', () => {
    const passage = demarrer();
    const meche = allumer(passage);
    const fin = jouerJusquALaFin(demarrer());

    for (const session of [passage, meche, fin]) {
      assert.throws(
        () => mancheSuivante(session, THEMES, mulberry32(1), horlogeFigee(DEBUT + 3_600_000)),
        PHASE_INCORRECTE,
      );
    }
  });
});

describe('départage des ex æquo', () => {
  /** Joue les manches prévues : la bombe explose chaque fois dans les mains d'Alice. */
  function aliceExploseAChaqueManche(nombre: number): SessionBombe {
    let session = demarrer({ prenoms: prenoms(nombre), manches: 3 });
    for (let manche = 1; manche < 3; manche++) {
      session = suivante(exploser(allumer(session)));
    }
    return exploser(allumer(session));
  }

  it('ne départage personne quand un seul joueur finit en tête', () => {
    // Manche 1 : Alice. Manche 2 : Alice passe à Bruno. Manche 3 : Bruno garde la bombe.
    let session = suivante(exploser(allumer(demarrer({ prenoms: prenoms(3), manches: 3 }))));
    session = suivante(exploser(passer(allumer(session))));
    const fin = suivante(exploser(allumer(session)));

    assert.equal(fin.etape.phase, 'fin');
    assert.equal(fin.departage, undefined);
    assert.equal(departageEnCours(fin), false);
  });

  it('lance une manche de départage entre les seuls ex æquo après la dernière manche', () => {
    const derniere = aliceExploseAChaqueManche(3);
    const departage = suivante(derniere);

    assert.deepEqual(departage.etape, { phase: 'passage' });
    assert.equal(departageEnCours(departage), true);
    assert.deepEqual(joueursEnLice(departage), [1, 2]);
    assert.equal(departage.manche, 3);
    assert.notEqual(departage.theme, derniere.theme);
    assert.equal(departage.themesJoues.length, 4);
  });

  it('fait commencer le départage par le premier ex æquo après le dernier perdant', () => {
    assert.equal(joueurEnCours(suivante(aliceExploseAChaqueManche(4))).prenom, 'Bruno');
  });

  it('ne passe le téléphone qu’entre les joueurs du départage', () => {
    let session = allumer(suivante(aliceExploseAChaqueManche(4)));
    const tenants: string[] = [];
    for (let passage = 0; passage < 4; passage++) {
      session = passer(session);
      tenants.push(joueurEnCours(session).prenom);
    }

    assert.deepEqual(tenants, ['Chloé', 'David', 'Bruno', 'Chloé']);
    assert.equal(joueurAVenir(session).prenom, 'David');
  });

  it('sort du départage celui qui tient la bombe quand elle explose, sans donner de points', () => {
    const explosion = exploser(passer(allumer(suivante(aliceExploseAChaqueManche(4)))));
    const manche = resultatDeLaManche(explosion);

    assert.deepEqual(explosion.departage, [2]);
    assert.deepEqual(explosion.explosions, [0, 0, 0]);
    assert.equal(manche.perdant.prenom, 'Chloé');
    assert.deepEqual(
      manche.gagnants.map((joueur) => joueur.prenom),
      ['Bruno', 'David'],
    );
    assert.equal(manche.points, 0);
    assert.equal(manche.derniere, false);
  });

  it('recommence tant qu’il reste plus d’un joueur, puis donne la victoire au dernier', () => {
    // Départage 1 : Bruno, Chloé et David ; Chloé explose. Départage 2 : Bruno et David.
    const premiere = exploser(passer(allumer(suivante(aliceExploseAChaqueManche(4)))));
    const deuxieme = suivante(premiere);

    assert.deepEqual(deuxieme.etape, { phase: 'passage' });
    assert.deepEqual(joueursEnLice(deuxieme), [1, 3]);
    assert.equal(joueurEnCours(deuxieme).prenom, 'David');
    assert.notEqual(deuxieme.theme, premiere.theme);

    const explosion = exploser(allumer(deuxieme));
    const manche = resultatDeLaManche(explosion);
    assert.equal(manche.perdant.prenom, 'David');
    assert.deepEqual(
      manche.gagnants.map((joueur) => joueur.prenom),
      ['Bruno'],
    );
    assert.equal(manche.derniere, true);

    const fin = suivante(explosion);
    assert.equal(fin.etape.phase, 'fin');
    assert.deepEqual(fin.departage, [2, 3]);
    assert.deepEqual(resultatDeLaPartie(fin).joueurs, [
      { id: 0, prenom: 'Alice', explosions: 3, points: 0, gagnant: false },
      { id: 1, prenom: 'Bruno', explosions: 0, points: 3, gagnant: true },
      { id: 2, prenom: 'Chloé', explosions: 0, points: 3, gagnant: false },
      { id: 3, prenom: 'David', explosions: 0, points: 3, gagnant: false },
    ]);
  });

  it('ne départage pas une égalité parfaite : la partie finit, tout le monde gagne', () => {
    // Chacun perd une manche : Alice, puis Bruno, puis Chloé.
    let session = suivante(exploser(allumer(demarrer({ prenoms: prenoms(3), manches: 3 }))));
    session = suivante(exploser(passer(allumer(session))));
    const derniere = exploser(passer(allumer(session)));

    assert.equal(resultatDeLaManche(derniere).derniere, true);
    const fin = suivante(derniere);
    assert.equal(fin.etape.phase, 'fin');
    assert.equal(departageEnCours(fin), false);
    assert.deepEqual(
      resultatDeLaPartie(fin).joueurs.map((joueur) => joueur.gagnant),
      [true, true, true],
    );
  });

  it('n’annonce pas de manche explosive pendant le départage, qui ne rapporte rien', () => {
    let session = demarrer({ prenoms: prenoms(4), manches: 3, derniereMancheExplosive: true });
    for (let manche = 1; manche <= 3; manche++) {
      session = suivante(exploser(allumer(session)));
    }

    assert.equal(departageEnCours(session), true);
    assert.equal(mancheExplosive(session), false);
    assert.equal(resultatDeLaManche(exploser(allumer(session))).points, 0);
  });

  it('ouvre le départage chez le suivant du perdant dans le sens de la tablée, même après un demi-tour', () => {
    // Alice perd les manches 1 et 2. À la manche 3, elle passe à Bruno avec un tirage qui
    // inverse le sens, et la bombe explose chez Bruno : Chloé et David restent ex æquo en tête.
    let session = demarrer({ prenoms: prenoms(4), manches: 3, demiTour: true });
    session = suivante(exploser(allumer(session)));
    session = suivante(exploser(allumer(session)));
    const meche = allumer(session);
    const demiTour = figer(
      passerLeTelephone(meche, () => 0, horlogeFigee(meche.dernierGeste + 600)),
    );
    assert.equal(joueurEnCours(demiTour).prenom, 'Bruno');
    assert.equal(demiTour.sens, 'inverse');

    const departage = suivante(exploser(demiTour));

    assert.equal(departageEnCours(departage), true);
    assert.deepEqual(joueursEnLice(departage), [2, 3]);
    // À rebours, ce serait David : Alice, hors du départage, est sautée.
    assert.equal(joueurEnCours(departage).prenom, 'Chloé');
    assert.equal(departage.sens, 'tablee');
    assert.equal(departage.demiTour, false);
    assert.equal(joueurAVenir(departage).prenom, 'David');
  });

  it('se relit après un rechargement, à chaque étape du départage', () => {
    const passage = suivante(aliceExploseAChaqueManche(4));
    const meche = passer(allumer(passage));
    const explosion = exploser(meche);
    for (const session of [passage, meche, explosion, suivante(explosion)]) {
      const relue = JSON.parse(JSON.stringify(session)) as SessionBombe;
      assert.equal(estSessionBombe(relue), true, session.etape.phase);
      assert.deepEqual(relue, session);
    }
  });

  it('repart sans départage pour « Rejouer »', () => {
    const fin = jouerJusquALaFin(demarrer({ prenoms: prenoms(3), manches: 3 }));
    const nouvelle = rejouer(
      fin,
      THEMES,
      mulberry32(9),
      horlogeFigee(fin.dernierGeste + PLUS_TARD),
    );

    assert.equal(nouvelle.departage, undefined);
    assert.equal(departageEnCours(nouvelle), false);
    assert.deepEqual(joueursEnLice(nouvelle), [0, 1, 2]);
  });
});

describe('resultatDeLaPartie', () => {
  it('compte les explosions et les points de chacun', () => {
    // Manche 1 : Alice. Manche 2 : Alice passe à Bruno. Manche 3 : Bruno garde la bombe.
    let session = suivante(exploser(allumer(demarrer({ prenoms: prenoms(3), manches: 3 }))));
    session = suivante(exploser(passer(allumer(session))));
    session = suivante(exploser(allumer(session)));

    assert.deepEqual(resultatDeLaPartie(session).joueurs, [
      { id: 0, prenom: 'Alice', explosions: 1, points: 2, gagnant: false },
      { id: 1, prenom: 'Bruno', explosions: 2, points: 1, gagnant: false },
      { id: 2, prenom: 'Chloé', explosions: 0, points: 3, gagnant: true },
    ]);
  });

  it('ne désigne qu’un gagnant, celui du départage, quand plusieurs finissent ex æquo', () => {
    // Alice garde la bombe à chaque manche, puis Bruno au départage.
    const fin = jouerJusquALaFin(demarrer({ prenoms: prenoms(3), manches: 3 }));

    assert.deepEqual(
      resultatDeLaPartie(fin).joueurs.map((joueur) => joueur.gagnant),
      [false, false, true],
    );
  });

  it('désigne encore tous les ex æquo d’une partie finie avant le départage', () => {
    const fin = jouerJusquALaFin(demarrer({ prenoms: prenoms(3), manches: 3 }));
    const ancienne = { ...fin } as Record<string, unknown>;
    delete ancienne['departage'];

    assert.deepEqual(
      resultatDeLaPartie(ancienne as unknown as SessionBombe).joueurs.map(
        (joueur) => joueur.gagnant,
      ),
      [false, true, true],
    );
  });

  it('distribue à chaque manche un point de moins qu’il y a de joueurs', () => {
    pourChaqueGraine((alea, graine) => {
      const nombre = 3 + Math.floor(alea() * 10);
      let session = demarrer({ prenoms: prenoms(nombre), manches: 5 }, alea);
      while (session.etape.phase !== 'fin') {
        session = allumer(session, alea);
        for (let passages = Math.floor(alea() * 8); passages > 0; passages--) {
          session = passer(session);
        }
        session = suivante(exploser(session), alea);
      }
      const { joueurs } = resultatDeLaPartie(session);

      assert.equal(
        joueurs.reduce((somme, joueur) => somme + joueur.points, 0),
        5 * (nombre - 1),
        `graine ${graine}`,
      );
      assert.equal(
        joueurs.reduce((somme, joueur) => somme + joueur.explosions, 0),
        5,
        `graine ${graine}`,
      );
      assert.equal(estSessionBombe(JSON.parse(JSON.stringify(session))), true, `graine ${graine}`);
      // Un seul gagnant, sauf égalité parfaite, qui ne se départage pas : tout le monde gagne.
      const egaliteParfaite = joueurs.every((joueur) => joueur.points === joueurs[0].points);
      assert.equal(
        joueurs.filter((joueur) => joueur.gagnant).length,
        egaliteParfaite ? nombre : 1,
        `graine ${graine}`,
      );
    });
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => resultatDeLaPartie(demarrer()), PHASE_INCORRECTE);
    assert.throws(() => resultatDeLaPartie(exploser(allumer(demarrer()))), PHASE_INCORRECTE);
  });
});

describe('rejouer', () => {
  it('relance une partie avec les mêmes réglages et de nouveaux thèmes', () => {
    pourChaqueGraine((alea, graine) => {
      const fin = jouerJusquALaFin(demarrer({ manches: 3 }, alea), alea);
      const session = rejouer(fin, THEMES, alea, horlogeFigee(fin.dernierGeste + PLUS_TARD));

      assert.deepEqual(session.configuration, fin.configuration);
      assert.equal(session.manche, 1);
      assert.deepEqual(session.etape, { phase: 'passage' });
      assert.deepEqual(session.explosions, []);
      assert.ok(!fin.themesJoues.includes(session.theme), `graine ${graine}`);
      assert.deepEqual(session.themesJoues, [...fin.themesJoues, session.theme]);
    });
  });

  it('garde la mèche choisie pour la partie suivante', () => {
    const fin = jouerJusquALaFin(demarrer({ meche: 'courte' }));
    const nouvelle = rejouer(
      fin,
      THEMES,
      mulberry32(9),
      horlogeFigee(fin.dernierGeste + PLUS_TARD),
    );

    assert.equal(nouvelle.configuration.meche, 'courte');
  });

  it('ignore un toucher trop rapproché de « Voir les résultats »', () => {
    const fin = jouerJusquALaFin(demarrer());

    assert.equal(rejouer(fin, THEMES, mulberry32(1), horlogeFigee(fin.dernierGeste + 499)), fin);
  });

  it('ne se fait que depuis l’écran de fin', () => {
    const passage = demarrer();
    const meche = allumer(passage);
    const explosion = exploser(meche);

    for (const session of [passage, meche, explosion]) {
      assert.throws(
        () => rejouer(session, THEMES, mulberry32(1), horlogeFigee(DEBUT + 3_600_000)),
        PHASE_INCORRECTE,
      );
    }
  });
});

describe('transitions', () => {
  it('ne modifient jamais la session reçue', () => {
    // Toutes les sessions des aides sont figées : une mutation lèverait une erreur.
    assert.doesNotThrow(() => jouerJusquALaFin(demarrer({ manches: 10 })));
  });
});
