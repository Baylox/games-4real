import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  configuration,
  erreurDeCode,
  mulberry32,
  pourChaqueGraine,
  prenoms,
  SUJETS,
  THEMES,
} from '../domaine/aides-test';
import { ordreJuste } from '../domaine/rangement';
import {
  auRangement,
  demarrer,
  jouerJusquALaFin,
  lireEtPasser,
  ordreEnCours,
  ordreToutFaux,
  ranger,
  reveler,
  suivante,
  toutLeMondeALu,
} from './aides-test';
import {
  capitaine,
  joueursARanger,
  lecteur,
  resultatDeLaManche,
  resultatDeLaPartie,
} from './lecture';
import {
  demarrerSession,
  descendreJoueur,
  joueurSuivant,
  mancheSuivante,
  monterJoueur,
  passerAuRangement,
  rejouer,
  validerLOrdre,
  voirNumero,
} from './session';
import type { SessionDe1A10 } from './types';
import { estSessionDe1A10 } from './validation';

const PHASE_INCORRECTE = erreurDeCode('PHASE_INCORRECTE');

describe('demarrerSession', () => {
  it('commence à la première manche : le capitaine, premier de la tablée, lit son numéro', () => {
    pourChaqueGraine((alea) => {
      const session = demarrer({}, alea);

      assert.equal(session.manche, 1);
      assert.deepEqual(session.etape, { phase: 'lecture', joueur: 0, vu: false });
      assert.deepEqual(capitaine(session), { id: 0, prenom: 'Alice' });
      assert.deepEqual(session.manchesJouees, []);
    });
  });

  it('donne à chacun un numéro de 1 à 10, tous différents', () => {
    pourChaqueGraine((alea, graine) => {
      const { numeros } = demarrer({ prenoms: prenoms(10) }, alea);

      assert.deepEqual(
        [...numeros].sort((a, b) => a - b),
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        `graine ${graine}`,
      );
    });
  });

  it('tire un thème de la liste et l’ajoute à l’historique', () => {
    pourChaqueGraine((alea) => {
      const session = demarrer({}, alea, [SUJETS[0]]);

      assert.ok(THEMES.includes(session.theme));
      assert.notEqual(session.theme.sujet, SUJETS[0]);
      assert.deepEqual(session.themesJoues, [SUJETS[0], session.theme.sujet]);
    });
  });

  it('garde une copie de la configuration', () => {
    const origine = configuration();
    const session = demarrerSession(origine, THEMES, [], mulberry32(1));

    assert.deepEqual(session.configuration, origine);
    assert.notEqual(session.configuration.prenoms, origine.prenoms);
  });

  it('refuse une configuration invalide', () => {
    assert.throws(
      () => demarrerSession(configuration({ prenoms: prenoms(2) }), THEMES, [], mulberry32(1)),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
    assert.throws(
      () => demarrerSession(configuration({ prenoms: prenoms(11) }), THEMES, [], mulberry32(1)),
      erreurDeCode('TROP_DE_JOUEURS'),
    );
  });

  it('donne une session valide et sérialisable', () => {
    pourChaqueGraine((alea) => {
      const session = demarrer({}, alea);

      assert.equal(estSessionDe1A10(session), true);
      assert.deepEqual(JSON.parse(JSON.stringify(session)), session);
    });
  });
});

describe('lecture des numéros', () => {
  it('ne montre que le numéro du joueur qui tient le téléphone', () => {
    const session = demarrer();

    assert.deepEqual(lecteur(session), {
      id: 0,
      prenom: 'Alice',
      numero: session.numeros[0],
      vu: false,
      dernier: false,
      capitaine: true,
    });
    assert.deepEqual(lecteur(lireEtPasser(session)), {
      id: 1,
      prenom: 'Bruno',
      numero: session.numeros[1],
      vu: false,
      dernier: false,
      capitaine: false,
    });
  });

  it('retient que le joueur a vu son numéro', () => {
    const vu = voirNumero(demarrer());

    assert.deepEqual(vu.etape, { phase: 'lecture', joueur: 0, vu: true });
    assert.equal(voirNumero(vu), vu);
  });

  it('ne passe pas le téléphone tant que le joueur n’a pas vu son numéro', () => {
    assert.throws(() => joueurSuivant(demarrer()), erreurDeCode('NUMERO_PAS_VU'));
  });

  it('fait le tour de la table à partir du capitaine, puis laisse la parole à la table', () => {
    let session = demarrer();
    const lecteurs: string[] = [];
    while (session.etape.phase === 'lecture') {
      lecteurs.push(lecteur(session).prenom);
      assert.equal(lecteur(session).dernier, lecteurs.length === 4);
      session = lireEtPasser(session);
    }

    assert.deepEqual(lecteurs, ['Alice', 'Bruno', 'Chloé', 'David']);
    assert.deepEqual(session.etape, { phase: 'reponses' });
  });

  it('ne change ni les numéros ni le thème pendant que le téléphone tourne', () => {
    const debut = demarrer();
    const fin = toutLeMondeALu(debut);

    assert.deepEqual(fin.numeros, debut.numeros);
    assert.equal(fin.theme, debut.theme);
  });

  it('ne montre plus aucun numéro une fois la lecture finie', () => {
    for (const session of [toutLeMondeALu(), auRangement()]) {
      assert.throws(() => lecteur(session), PHASE_INCORRECTE);
      assert.throws(() => voirNumero(session), PHASE_INCORRECTE);
      assert.throws(() => joueurSuivant(session), PHASE_INCORRECTE);
    }
  });
});

describe('rangement par le capitaine', () => {
  it('ne commence qu’une fois que toute la table a lu son numéro', () => {
    assert.throws(() => passerAuRangement(demarrer()), PHASE_INCORRECTE);
    assert.throws(() => passerAuRangement(auRangement()), PHASE_INCORRECTE);
  });

  it('présente les joueurs dans l’ordre de la tablée, qui ne dit rien des numéros', () => {
    pourChaqueGraine((alea) => {
      const session = auRangement(demarrer({}, alea));

      assert.deepEqual(session.etape, { phase: 'rangement', ordre: [0, 1, 2, 3] });
      assert.deepEqual(
        joueursARanger(session).map((joueur) => joueur.prenom),
        ['Alice', 'Bruno', 'Chloé', 'David'],
      );
    });
  });

  it('fait monter et descendre un joueur d’une place', () => {
    const session = auRangement();

    assert.deepEqual(ordreEnCours(monterJoueur(session, 2)), [0, 2, 1, 3]);
    assert.deepEqual(ordreEnCours(descendreJoueur(session, 0)), [1, 0, 2, 3]);
  });

  it('ne bouge pas le premier vers le haut ni le dernier vers le bas', () => {
    const session = auRangement();

    assert.equal(monterJoueur(session, 0), session);
    assert.equal(descendreJoueur(session, 3), session);
  });

  it('refuse une place qui n’existe pas', () => {
    assert.throws(() => monterJoueur(auRangement(), 4), erreurDeCode('PLACE_INVALIDE'));
    assert.throws(() => descendreJoueur(auRangement(), -1), erreurDeCode('PLACE_INVALIDE'));
  });

  it('ne se fait que pendant le rangement', () => {
    for (const session of [demarrer(), toutLeMondeALu(), reveler(), jouerJusquALaFin()]) {
      assert.throws(() => monterJoueur(session, 1), PHASE_INCORRECTE);
      assert.throws(() => descendreJoueur(session, 1), PHASE_INCORRECTE);
      assert.throws(() => validerLOrdre(session), PHASE_INCORRECTE);
      assert.throws(() => joueursARanger(session), PHASE_INCORRECTE);
    }
  });

  it('atteint n’importe quel ordre, dont l’ordre juste', () => {
    pourChaqueGraine((alea) => {
      const session = auRangement(demarrer({ prenoms: prenoms(6) }, alea));
      const voulu = ordreJuste(session.numeros);

      assert.deepEqual(ordreEnCours(ranger(session, voulu)), voulu);
    });
  });
});

describe('révélation', () => {
  it('garde la manche jouée : l’ordre du capitaine et les numéros', () => {
    const rangement = auRangement();
    const session = validerLOrdre(rangement);

    assert.deepEqual(session.etape, { phase: 'revelation' });
    assert.deepEqual(session.manchesJouees, [{ ordre: [0, 1, 2, 3], numeros: rangement.numeros }]);
  });

  it('donne 1 point à chaque joueur bien rangé et 2 de plus au capitaine sans faute', () => {
    pourChaqueGraine((alea) => {
      const resultat = resultatDeLaManche(reveler(auRangement(demarrer({}, alea))));

      assert.equal(resultat.sansFaute, true);
      assert.equal(resultat.bonus, 2);
      assert.deepEqual(resultat.capitaine, { id: 0, prenom: 'Alice' });
      assert.equal(resultat.bienPlaces, 4);
      for (const place of resultat.places) {
        assert.equal(place.bienPlace, true);
        assert.equal(place.points, place.id === 0 ? 3 : 1);
      }
    });
  });

  it('révèle les numéros dans l’ordre choisi par le capitaine', () => {
    const rangement = auRangement();
    const ordre = ordreToutFaux(rangement);
    const resultat = resultatDeLaManche(reveler(rangement, ordre));

    assert.deepEqual(
      resultat.places.map((place) => place.id),
      ordre,
    );
    assert.deepEqual(
      resultat.places.map((place) => place.numero),
      ordre.map((joueur) => rangement.numeros[joueur]),
    );
    assert.deepEqual(
      resultat.places.map((place) => place.prenom),
      ordre.map((joueur) => rangement.configuration.prenoms[joueur]),
    );
  });

  it('ne donne rien à personne quand l’ordre est tout faux', () => {
    const rangement = auRangement();
    const resultat = resultatDeLaManche(reveler(rangement, ordreToutFaux(rangement)));

    assert.equal(resultat.sansFaute, false);
    assert.equal(resultat.bienPlaces, 0);
    assert.ok(resultat.places.every((place) => !place.bienPlace && place.points === 0));
  });

  it('dit si c’était la dernière manche, sinon qui sera le prochain capitaine', () => {
    let session = reveler(auRangement(demarrer({ manches: 3 })));
    assert.equal(resultatDeLaManche(session).derniere, false);
    assert.deepEqual(resultatDeLaManche(session).capitaineSuivant, { id: 1, prenom: 'Bruno' });
    session = reveler(auRangement(suivante(session)));
    assert.equal(resultatDeLaManche(session).derniere, false);
    session = reveler(auRangement(suivante(session)));
    assert.equal(resultatDeLaManche(session).derniere, true);
    assert.equal(resultatDeLaManche(session).capitaineSuivant, null);
  });

  it('ne se lit qu’à la révélation', () => {
    for (const session of [demarrer(), toutLeMondeALu(), auRangement(), jouerJusquALaFin()]) {
      assert.throws(() => resultatDeLaManche(session), PHASE_INCORRECTE);
    }
  });
});

describe('mancheSuivante', () => {
  it('change de capitaine, qui lit son numéro le premier', () => {
    const session = suivante(reveler());

    assert.equal(session.manche, 2);
    assert.deepEqual(session.etape, { phase: 'lecture', joueur: 1, vu: false });
    assert.deepEqual(capitaine(session), { id: 1, prenom: 'Bruno' });
    assert.equal(lecteur(session).capitaine, true);
  });

  it('fait lire toute la table à partir du nouveau capitaine', () => {
    let session = suivante(reveler());
    const lecteurs: string[] = [];
    while (session.etape.phase === 'lecture') {
      lecteurs.push(lecteur(session).prenom);
      session = lireEtPasser(session);
    }

    assert.deepEqual(lecteurs, ['Bruno', 'Chloé', 'David', 'Alice']);
  });

  it('redistribue les numéros et tire un thème qui n’a pas été joué', () => {
    pourChaqueGraine((alea, graine) => {
      const revelee = reveler();
      const session = suivante(revelee, alea);

      assert.equal(new Set(session.numeros).size, 4, `graine ${graine}`);
      assert.notEqual(session.theme.sujet, revelee.theme.sujet, `graine ${graine}`);
      assert.deepEqual(session.themesJoues, [...revelee.themesJoues, session.theme.sujet]);
      assert.equal(estSessionDe1A10(session), true);
    });
  });

  it('fait tourner le capitaine sur toute la table, puis revient au premier', () => {
    let session: SessionDe1A10 = demarrer({ prenoms: prenoms(3), manches: 5 });
    const capitaines: string[] = [];
    while (session.etape.phase !== 'fin') {
      capitaines.push(capitaine(session).prenom);
      session = suivante(reveler(auRangement(session)));
    }

    assert.deepEqual(capitaines, ['Alice', 'Bruno', 'Chloé', 'Alice', 'Bruno']);
  });

  it('finit la partie après la dernière manche', () => {
    const session = jouerJusquALaFin(demarrer({ manches: 3 }));

    assert.deepEqual(session.etape, { phase: 'fin' });
    assert.equal(session.manche, 3);
    assert.equal(session.manchesJouees.length, 3);
    assert.equal(estSessionDe1A10(session), true);
  });

  it('ne se fait que depuis la révélation', () => {
    for (const session of [demarrer(), toutLeMondeALu(), auRangement(), jouerJusquALaFin()]) {
      assert.throws(() => mancheSuivante(session, THEMES, mulberry32(1)), PHASE_INCORRECTE);
    }
  });
});

describe('fin de partie', () => {
  it('cumule les points de chacun : sans faute, le capitaine de chaque manche marque 3 points', () => {
    // Trois manches sans faute à quatre : 1 point par manche, 2 de plus pour Alice, Bruno et Chloé.
    const { joueurs } = resultatDeLaPartie(jouerJusquALaFin(demarrer({ manches: 3 })));

    assert.deepEqual(joueurs, [
      { id: 0, prenom: 'Alice', bonnesPlaces: 3, points: 5, gagnant: true },
      { id: 1, prenom: 'Bruno', bonnesPlaces: 3, points: 5, gagnant: true },
      { id: 2, prenom: 'Chloé', bonnesPlaces: 3, points: 5, gagnant: true },
      { id: 3, prenom: 'David', bonnesPlaces: 3, points: 3, gagnant: false },
    ]);
  });

  it('ne donne aucun point pour une partie rangée tout de travers', () => {
    let session: SessionDe1A10 = demarrer({ manches: 3 });
    while (session.etape.phase !== 'fin') {
      const rangement = auRangement(session);
      session = suivante(reveler(rangement, ordreToutFaux(rangement)));
    }

    const { joueurs } = resultatDeLaPartie(session);
    assert.ok(joueurs.every((joueur) => joueur.points === 0 && joueur.bonnesPlaces === 0));
    assert.ok(joueurs.every((joueur) => joueur.gagnant));
  });

  it('ne se lit qu’à la fin', () => {
    for (const session of [demarrer(), toutLeMondeALu(), auRangement(), reveler()]) {
      assert.throws(() => resultatDeLaPartie(session), PHASE_INCORRECTE);
    }
  });

  it('rejoue avec les mêmes réglages, sans rejouer les thèmes de la partie', () => {
    pourChaqueGraine((alea) => {
      const finie = jouerJusquALaFin(demarrer({ manches: 3 }));
      const session = rejouer(finie, THEMES, alea);

      assert.deepEqual(session.configuration, finie.configuration);
      assert.equal(session.manche, 1);
      assert.deepEqual(session.etape, { phase: 'lecture', joueur: 0, vu: false });
      assert.deepEqual(session.manchesJouees, []);
      assert.ok(!finie.themesJoues.includes(session.theme.sujet));
    });
  });

  it('ne rejoue que depuis l’écran de fin', () => {
    for (const session of [demarrer(), toutLeMondeALu(), auRangement(), reveler()]) {
      assert.throws(() => rejouer(session, THEMES, mulberry32(1)), PHASE_INCORRECTE);
    }
  });
});

describe('une partie entière', () => {
  it('reste valide et sérialisable à chaque étape, quelle que soit la graine', () => {
    pourChaqueGraine((alea, graine) => {
      let session: SessionDe1A10 = demarrer({ prenoms: prenoms(3 + (graine % 8)) }, alea);
      const verifier = (): void => {
        assert.equal(estSessionDe1A10(session), true, `graine ${graine}, ${session.etape.phase}`);
        assert.deepEqual(JSON.parse(JSON.stringify(session)), session);
      };
      while (session.etape.phase !== 'fin') {
        verifier();
        session = toutLeMondeALu(session);
        verifier();
        session = auRangement(session);
        verifier();
        session = reveler(session, graine % 2 === 0 ? undefined : ordreToutFaux(session));
        verifier();
        session = suivante(session, alea);
      }
      verifier();
    });
  });
});
