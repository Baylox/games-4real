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

  it('fait ouvrir chaque manche par le joueur suivant de la tablée', () => {
    const ouvreurs: number[] = [];
    let session = demarrer({ manches: 5 });
    while (session.etape.phase !== 'fin') {
      ouvreurs.push(session.joueur);
      session = figer(mancheSuivante(mancheEclair(session)));
    }
    assert.deepEqual(ouvreurs, [0, 1, 2, 0, 1]);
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
