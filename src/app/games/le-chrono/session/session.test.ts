import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, figer, prenoms } from '../domaine/aides-test';
import {
  DEPART,
  demarrer,
  demarrerUneAnciennePartie,
  essayer,
  jouerJusquALaFin,
  jouerLaManche,
  mancheDeLExemple,
} from './aides-test';
import {
  arreter,
  cEstMoi,
  demarrerSession,
  interrompre,
  mancheSuivante,
  partir,
  rejouer,
} from './session';

const ALICE = 0;
const BRUNO = 1;
const CHLOE = 2;

describe('début de partie', () => {
  it('commence la manche 1, téléphone à passer au premier de la tablée, aucun temps', () => {
    const session = demarrer();

    assert.equal(session.manche, 1);
    assert.equal(session.joueur, ALICE);
    assert.deepEqual(session.temps, [null, null, null]);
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

describe('l’essai d’un joueur', () => {
  it('ne lance rien avant « C’est moi », puis attend « Partir »', () => {
    assert.throws(() => partir(demarrer(), DEPART), erreurDeCode('PHASE_INCORRECTE'));
    assert.deepEqual(cEstMoi(demarrer()).etape, { phase: 'essai', interrompu: false });
  });

  it('garde l’heure du départ dans la session', () => {
    const session = figer(partir(figer(cEstMoi(demarrer())), DEPART));

    assert.deepEqual(session.etape, { phase: 'chrono', depart: DEPART });
    assert.equal(session.joueur, ALICE);
  });

  it('au « Stop », retient le temps au centième et passe le téléphone au suivant', () => {
    const session = essayer(demarrer(), 9_620);

    assert.deepEqual(session.temps, [962, null, null]);
    assert.equal(session.joueur, BRUNO);
    assert.deepEqual(session.etape, { phase: 'passage' });
  });

  it('ne s’arrête que pendant le chrono', () => {
    assert.throws(() => arreter(demarrer(), DEPART), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => arreter(cEstMoi(demarrer()), DEPART), erreurDeCode('PHASE_INCORRECTE'));
  });

  it('montre la révélation après l’essai du dernier de la tablée, comme dans l’exemple', () => {
    const session = mancheDeLExemple();

    assert.deepEqual(session.etape, { phase: 'revelation' });
    assert.deepEqual(session.temps, [962, 1_041, 1_008]);
    assert.deepEqual(session.manchesJouees, [[962, 1_041, 1_008]]);
    assert.equal(session.joueur, CHLOE);
  });
});

describe('un essai interrompu', () => {
  it('recommence depuis « Partir », en le disant, sans garder l’heure du départ', () => {
    const lance = figer(partir(figer(cEstMoi(demarrer())), DEPART));
    const session = figer(interrompre(lance));

    assert.deepEqual(session.etape, { phase: 'essai', interrompu: true });
    assert.equal(session.joueur, ALICE);
    assert.deepEqual(session.temps, [null, null, null]);
  });

  it('ne change rien hors du chrono', () => {
    for (const session of [demarrer(), figer(cEstMoi(demarrer())), mancheDeLExemple()]) {
      assert.equal(interrompre(session), session);
    }
  });

  it('se rejoue ensuite comme un essai ordinaire', () => {
    let session = figer(interrompre(figer(partir(figer(cEstMoi(demarrer())), DEPART))));
    session = figer(partir(session, DEPART + 60_000));
    session = figer(arreter(session, DEPART + 60_000 + 10_000));
    assert.deepEqual(session.temps, [1_000, null, null]);
  });
});

describe('manches suivantes', () => {
  it('repart du premier de la tablée, sans temps, avec la cible suivante', () => {
    const session = figer(mancheSuivante(mancheDeLExemple()));

    assert.equal(session.manche, 2);
    assert.equal(session.joueur, ALICE);
    assert.deepEqual(session.temps, [null, null, null]);
    assert.deepEqual(session.etape, { phase: 'passage' });
    assert.equal(session.manchesJouees.length, 1);
  });

  it('finit la partie après la dernière manche', () => {
    const session = jouerJusquALaFin(demarrer());

    assert.deepEqual(session.etape, { phase: 'fin' });
    assert.equal(session.manche, 3);
    assert.equal(session.manchesJouees.length, 3);
  });

  it('se joue en 5 manches, et à deux', () => {
    assert.equal(jouerJusquALaFin(demarrer({ manches: 5 })).manchesJouees.length, 5);
    const aDeux = jouerLaManche(demarrer({ prenoms: prenoms(2) }), 10_000, 11_000);
    assert.deepEqual(aDeux.etape, { phase: 'revelation' });
  });

  it('rejoue une partie neuve avec les mêmes joueurs', () => {
    const session = figer(rejouer(jouerJusquALaFin(demarrer())));

    assert.deepEqual(session, demarrer());
  });

  it('rejoue une partie enregistrée avec l’ancienne série « petits » aux cibles de 10, 15, 20 secondes', () => {
    const session = figer(rejouer(jouerJusquALaFin(demarrerUneAnciennePartie('petits'))));

    assert.deepEqual(session, demarrer());
  });

  it('refuse chaque geste hors de son écran', () => {
    assert.throws(() => mancheSuivante(demarrer()), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => rejouer(demarrer()), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => cEstMoi(cEstMoi(demarrer())), erreurDeCode('PHASE_INCORRECTE'));
  });
});
