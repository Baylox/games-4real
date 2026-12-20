import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, figer, prenoms } from '../domaine/aides-test';
import {
  demarrer,
  jouer,
  jouerJusquALaFin,
  jusquALErreurDAlice,
  jusquAuBilan,
  mancheEclair,
} from './aides-test';
import { cEstMoi, continuer, demarrerSession, mancheSuivante, rejouer, toucher } from './session';

const ALICE = 0;
const BRUNO = 1;
const CHLOE = 2;

describe('début de partie', () => {
  it('commence la manche 1 avec une guirlande vide, téléphone à passer au premier de la tablée', () => {
    const session = demarrer();

    assert.equal(session.manche, 1);
    assert.deepEqual(session.guirlande, []);
    assert.equal(session.joueur, ALICE);
    assert.deepEqual(session.enLice, [true, true, true]);
    assert.equal(session.rejouees, 0);
    assert.deepEqual(session.justes, [0, 0, 0]);
    assert.deepEqual(session.manchesJouees, []);
    assert.deepEqual(session.etape, { phase: 'passage' });
  });

  it('refuse une configuration invalide', () => {
    assert.throws(
      () => demarrerSession(configuration({ prenoms: ['Alice'] })),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
  });

  it('garde sa propre copie des prénoms', () => {
    const noms = prenoms(3);
    const session = demarrerSession(configuration({ prenoms: noms }));
    noms.push('Intrus');
    assert.deepEqual(session.configuration.prenoms, ['Alice', 'Bruno', 'Chloé']);
  });
});

describe('le tour d’un joueur', () => {
  it('ne laisse rien toucher avant « C’est moi »', () => {
    assert.throws(() => toucher(demarrer(), 'rouge'), erreurDeCode('PHASE_INCORRECTE'));
    assert.deepEqual(cEstMoi(demarrer()).etape, { phase: 'jeu' });
  });

  it('sur une guirlande vide, la première papillote touchée est accrochée et le téléphone passe', () => {
    const session = jouer(demarrer(), 'rouge');

    assert.deepEqual(session.guirlande, ['rouge']);
    assert.equal(session.joueur, BRUNO);
    assert.equal(session.rejouees, 0);
    assert.deepEqual(session.justes, [0, 0, 0]);
    assert.deepEqual(session.etape, { phase: 'passage' });
  });

  it('compte chaque papillote rejouée juste, puis accroche la suivante au bout', () => {
    let session = jouer(demarrer(), 'rouge');
    session = jouer(session, 'rouge');
    assert.equal(session.rejouees, 1);
    assert.deepEqual(session.justes, [0, 1, 0]);
    assert.deepEqual(session.etape, { phase: 'jeu' });
    assert.equal(session.joueur, BRUNO);

    session = figer(toucher(session, 'vert'));
    assert.deepEqual(session.guirlande, ['rouge', 'vert']);
    assert.equal(session.joueur, CHLOE);
    assert.equal(session.rejouees, 0);
    assert.deepEqual(session.etape, { phase: 'passage' });
  });

  it('accepte deux fois la même papillote d’affilée', () => {
    let session = jouer(demarrer(), 'rouge');
    session = jouer(session, 'rouge', 'rouge');
    assert.deepEqual(session.guirlande, ['rouge', 'rouge']);
    session = jouer(session, 'rouge', 'rouge', 'or');
    assert.deepEqual(session.guirlande, ['rouge', 'rouge', 'or']);
    assert.deepEqual(session.justes, [0, 1, 2]);
  });

  it('refuse une couleur inconnue', () => {
    assert.throws(
      () => toucher(cEstMoi(demarrer()), 'jaune' as never),
      erreurDeCode('COULEUR_INCONNUE'),
    );
  });
});

describe('une papillote fausse', () => {
  it('élimine le joueur pour la manche et garde la bonne papillote, comme dans l’exemple', () => {
    const session = jusquALErreurDAlice();

    assert.deepEqual(session.etape, { phase: 'erreur', touchee: 'or', attendue: 'vert' });
    assert.equal(session.joueur, ALICE);
    assert.deepEqual(session.enLice, [false, true, true]);
    assert.deepEqual(session.guirlande, ['rouge', 'vert', 'or']);
    // Alice a rejoué « rouge » juste avant de se tromper.
    assert.deepEqual(session.justes, [1, 1, 2]);
  });

  it('laisse les autres continuer avec la même guirlande, au suivant en lice', () => {
    const session = figer(continuer(jusquALErreurDAlice()));

    assert.deepEqual(session.etape, { phase: 'passage' });
    assert.equal(session.joueur, BRUNO);
    assert.equal(session.rejouees, 0);
    assert.deepEqual(session.guirlande, ['rouge', 'vert', 'or']);
  });

  it('saute les joueurs éliminés quand le téléphone passe', () => {
    let session = figer(continuer(jusquALErreurDAlice()));
    session = jouer(session, 'rouge', 'vert', 'or', 'bleu');
    assert.equal(session.joueur, CHLOE);
    session = jouer(session, 'rouge', 'vert', 'or', 'bleu', 'violet');
    assert.equal(session.joueur, BRUNO, 'Alice est éliminée : le téléphone revient à Bruno');
  });

  it('arrête la manche quand il ne reste qu’un joueur en lice', () => {
    const session = jusquAuBilan();

    assert.deepEqual(session.etape, { phase: 'bilan' });
    assert.deepEqual(session.enLice, [false, true, false]);
    assert.deepEqual(session.manchesJouees, [{ justes: [1, 4, 4], dernier: BRUNO }]);
  });

  it('ne se continue que depuis l’écran de l’erreur', () => {
    assert.throws(() => continuer(demarrer()), erreurDeCode('PHASE_INCORRECTE'));
  });
});

describe('manches suivantes', () => {
  it('repart d’une guirlande vide, tout le monde en lice, ouverte par le voisin du précédent', () => {
    const session = figer(mancheSuivante(jusquAuBilan()));

    assert.equal(session.manche, 2);
    assert.deepEqual(session.guirlande, []);
    assert.deepEqual(session.enLice, [true, true, true]);
    assert.deepEqual(session.justes, [0, 0, 0]);
    assert.equal(session.joueur, BRUNO);
    assert.deepEqual(session.etape, { phase: 'passage' });
    assert.equal(session.manchesJouees.length, 1);
  });

  it('fait ouvrir chaque manche par le joueur suivant de la tablée, chacun autant de fois', () => {
    const ouvreurs = (session: ReturnType<typeof demarrer>): number[] => {
      const liste: number[] = [];
      while (session.etape.phase !== 'fin') {
        liste.push(session.joueur);
        session = figer(mancheSuivante(mancheEclair(session)));
      }
      return liste;
    };
    assert.deepEqual(ouvreurs(demarrer({ tours: 2 })), [0, 1, 2, 0, 1, 2]);
    assert.deepEqual(ouvreurs(demarrer({ prenoms: prenoms(4), tours: 1 })), [0, 1, 2, 3]);
    assert.deepEqual(ouvreurs(demarrer({ prenoms: prenoms(2), tours: 2 })), [0, 1, 0, 1]);
  });

  it('finit une partie enregistrée avant les tours de table après ses 3 ou 5 manches', () => {
    const ancienne = demarrer({ prenoms: prenoms(4), tours: undefined, manches: 3 });
    const fin = jouerJusquALaFin(ancienne);
    assert.equal(fin.manche, 3);
    assert.equal(fin.manchesJouees.length, 3);
  });

  it('rejoue une partie enregistrée avant les tours de table en 1 tour de table', () => {
    const ancienne = demarrer({ prenoms: prenoms(4), tours: undefined, manches: 5 });
    const revanche = figer(rejouer(jouerJusquALaFin(ancienne)));
    assert.equal(revanche.configuration.tours, 1);
    assert.equal(revanche.configuration.manches, undefined);
    assert.equal(jouerJusquALaFin(revanche).manchesJouees.length, 4);
  });

  it('finit la partie après la dernière manche', () => {
    const session = jouerJusquALaFin(demarrer());

    assert.deepEqual(session.etape, { phase: 'fin' });
    assert.equal(session.manche, 3);
    assert.equal(session.manchesJouees.length, 3);
  });

  it('se joue aussi à deux : la première erreur finit la manche', () => {
    let session = demarrer({ prenoms: prenoms(2) });
    session = jouer(session, 'or');
    session = jouer(session, 'vert');
    assert.deepEqual(session.etape, { phase: 'erreur', touchee: 'vert', attendue: 'or' });
    session = figer(continuer(session));
    assert.deepEqual(session.etape, { phase: 'bilan' });
    assert.deepEqual(session.manchesJouees, [{ justes: [0, 0], dernier: ALICE }]);
  });

  it('rejoue une partie neuve avec les mêmes joueurs', () => {
    const session = figer(rejouer(jouerJusquALaFin(demarrer())));

    assert.deepEqual(session, demarrer());
  });

  it('refuse chaque geste hors de son écran', () => {
    assert.throws(() => mancheSuivante(demarrer()), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => rejouer(demarrer()), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => cEstMoi(cEstMoi(demarrer())), erreurDeCode('PHASE_INCORRECTE'));
  });
});

describe('« Deux papillotes à la fois »', () => {
  const avecDeux = (): ReturnType<typeof demarrer> => demarrer({ deuxPapillotes: true });

  it('fait accrocher deux papillotes à celui qui ouvre la manche avant de passer le téléphone', () => {
    let session = jouer(avecDeux(), 'rouge');
    assert.deepEqual(session.guirlande, ['rouge']);
    assert.equal(session.joueur, ALICE);
    assert.equal(session.ajoutees, 1);
    assert.deepEqual(session.etape, { phase: 'jeu' });

    session = figer(toucher(session, 'vert'));
    assert.deepEqual(session.guirlande, ['rouge', 'vert']);
    assert.equal(session.joueur, BRUNO);
    assert.equal(session.ajoutees, 0);
    assert.equal(session.rejouees, 0);
    assert.deepEqual(session.etape, { phase: 'passage' });
  });

  it('déroule l’exemple des règles : rejouer toute la guirlande, puis en accrocher deux', () => {
    let session = jouer(avecDeux(), 'rouge', 'vert');
    session = jouer(session, 'rouge', 'vert', 'or');
    assert.equal(session.joueur, BRUNO, 'Bruno n’a accroché qu’une papillote : il garde la main');
    assert.equal(session.ajoutees, 1);
    session = figer(toucher(session, 'bleu'));
    assert.deepEqual(session.guirlande, ['rouge', 'vert', 'or', 'bleu']);
    assert.equal(session.joueur, CHLOE);
    assert.deepEqual(session.justes, [0, 2, 0]);

    session = jouer(session, 'rouge', 'vert', 'or', 'bleu', 'bleu', 'rouge');
    assert.deepEqual(session.guirlande, ['rouge', 'vert', 'or', 'bleu', 'bleu', 'rouge']);
    assert.equal(session.joueur, ALICE);
    assert.deepEqual(session.justes, [0, 2, 4]);
  });

  it('élimine comme avant sur une papillote fausse pendant le rejeu', () => {
    let session = jouer(avecDeux(), 'rouge', 'vert');
    session = jouer(session, 'rouge', 'or');

    assert.deepEqual(session.etape, { phase: 'erreur', touchee: 'or', attendue: 'vert' });
    assert.deepEqual(session.enLice, [true, false, true]);
    assert.deepEqual(session.justes, [0, 1, 0]);
    session = figer(continuer(session));
    assert.equal(session.joueur, CHLOE);
    assert.deepEqual(session.guirlande, ['rouge', 'vert']);
  });

  it('ne compte pas les papillotes accrochées comme rejouées', () => {
    let session = jouer(avecDeux(), 'rouge', 'vert');
    session = jouer(session, 'rouge', 'vert', 'or', 'or');
    assert.deepEqual(session.justes, [0, 2, 0]);
  });

  it('reprend une session relue au milieu d’un ajout double, à la deuxième papillote', () => {
    let session = jouer(avecDeux(), 'rouge', 'vert');
    session = jouer(session, 'rouge', 'vert', 'or');
    const relue = figer(JSON.parse(JSON.stringify(session)) as typeof session);

    const suite = figer(toucher(relue, 'bleu'));
    assert.deepEqual(suite.guirlande, ['rouge', 'vert', 'or', 'bleu']);
    assert.equal(suite.joueur, CHLOE);
    assert.deepEqual(suite.etape, { phase: 'passage' });
  });

  it('reprend une partie enregistrée avant l’option : une seule papillote par tour', () => {
    let session = jouer(demarrer(), 'rouge');
    session = jouer(session, 'rouge');
    const ancienne = JSON.parse(JSON.stringify(session)) as Record<string, unknown>;
    delete ancienne['ajoutees'];
    const relue = figer(ancienne as unknown as typeof session);

    const suite = figer(toucher(relue, 'vert'));
    assert.deepEqual(suite.guirlande, ['rouge', 'vert']);
    assert.equal(suite.joueur, CHLOE);
    assert.deepEqual(suite.etape, { phase: 'passage' });
  });

  it('garde l’option pour « Rejouer »', () => {
    const session = figer(rejouer(jouerJusquALaFin(avecDeux())));
    assert.equal(session.configuration.deuxPapillotes, true);
  });
});

describe('« À rebours »', () => {
  const aRebours = (surcharge = {}): ReturnType<typeof demarrer> =>
    demarrer({ aRebours: true, ...surcharge });

  it('déroule l’exemple de l’issue : rejouer de la dernière papillote à la première', () => {
    let session = jouer(aRebours(), 'rouge');
    session = jouer(session, 'rouge', 'vert');
    session = jouer(session, 'vert', 'rouge', 'bleu');
    assert.deepEqual(session.guirlande, ['rouge', 'vert', 'bleu']);
    assert.equal(session.joueur, ALICE);

    session = jouer(session, 'bleu', 'vert', 'rouge', 'or');
    assert.deepEqual(session.guirlande, ['rouge', 'vert', 'bleu', 'or']);
    assert.equal(session.joueur, BRUNO);
    assert.deepEqual(session.justes, [3, 1, 2]);
  });

  it('élimine qui rejoue la guirlande dans l’ordre habituel', () => {
    let session = jouer(aRebours(), 'rouge');
    session = jouer(session, 'rouge', 'vert');
    session = jouer(session, 'rouge');

    assert.deepEqual(session.etape, { phase: 'erreur', touchee: 'rouge', attendue: 'vert' });
    assert.deepEqual(session.enLice, [true, true, false]);
    assert.deepEqual(session.justes, [0, 1, 0]);
  });

  it('sans l’option, rejouer à rebours est une erreur', () => {
    let session = jouer(demarrer({ aRebours: false }), 'rouge');
    session = jouer(session, 'rouge', 'vert');
    session = jouer(session, 'vert');

    assert.deepEqual(session.etape, { phase: 'erreur', touchee: 'vert', attendue: 'rouge' });
  });

  it('avec « Deux papillotes à la fois », fait rejouer d’abord les deux dernières, la dernière accrochée en tête', () => {
    let session = jouer(aRebours({ deuxPapillotes: true }), 'rouge', 'vert');
    session = jouer(session, 'vert', 'rouge', 'or', 'bleu');
    assert.deepEqual(session.guirlande, ['rouge', 'vert', 'or', 'bleu']);
    assert.equal(session.joueur, CHLOE);

    session = jouer(session, 'bleu', 'or', 'vert', 'rouge', 'violet', 'orange');
    assert.equal(session.joueur, ALICE);
    assert.deepEqual(session.justes, [0, 2, 4]);

    const fausse = jouer(session, 'violet');
    assert.deepEqual(fausse.etape, { phase: 'erreur', touchee: 'violet', attendue: 'orange' });
  });

  it('garde l’option pour « Rejouer »', () => {
    const session = figer(rejouer(jouerJusquALaFin(aRebours())));
    assert.equal(session.configuration.aRebours, true);
  });
});
