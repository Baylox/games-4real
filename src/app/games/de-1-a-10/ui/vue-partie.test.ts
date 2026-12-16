import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pourChaqueGraine, prenoms } from '../domaine/aides-test';
import { ordreJuste } from '../domaine/rangement';
import {
  auRangement,
  demarrer,
  jouerJusquALaFin,
  lireEtPasser,
  ordreToutFaux,
  ranger,
  reveler,
  suivante,
  toutLeMondeALu,
} from '../session/aides-test';
import type { SessionDe1A10 } from '../session/types';
import { vueDeLaPartie } from './vue-partie';

/** Tous les nombres de la vue rangés sous une clé qui parle de numéro. */
function numerosDansLaVue(valeur: unknown, sousNumero = false): number[] {
  if (typeof valeur === 'number') {
    return sousNumero ? [valeur] : [];
  }
  if (valeur === null || typeof valeur !== 'object') {
    return [];
  }
  return Object.entries(valeur).flatMap(([cle, contenu]) =>
    numerosDansLaVue(contenu, sousNumero || /num[eé]ro/i.test(cle)),
  );
}

describe('vueDeLaPartie', () => {
  it('à la lecture, donne le thème, le capitaine et le seul numéro du joueur en cours', () => {
    const session = lireEtPasser(demarrer({ prenoms: prenoms(4), manches: 5 }));

    assert.deepEqual(vueDeLaPartie(session), {
      phase: 'lecture',
      manche: 1,
      manches: 5,
      theme: session.theme,
      capitaine: { id: 0, prenom: 'Alice', teinte: 'or' },
      joueur: {
        id: 1,
        prenom: 'Bruno',
        teinte: 'griotte',
        numero: session.numeros[1],
        vu: false,
        dernier: false,
        capitaine: false,
      },
    });
  });

  it('ne donne jamais le numéro d’un autre joueur pendant la lecture', () => {
    pourChaqueGraine((alea) => {
      let session: SessionDe1A10 = demarrer({ prenoms: prenoms(5) }, alea);
      while (session.etape.phase === 'lecture') {
        assert.deepEqual(numerosDansLaVue(vueDeLaPartie(session)), [
          session.numeros[session.etape.joueur],
        ]);
        session = lireEtPasser(session);
      }
    });
  });

  it('pendant les réponses, donne la table et le capitaine, sans aucun numéro', () => {
    const session = toutLeMondeALu(demarrer({ prenoms: prenoms(3), manches: 3 }));
    const vue = vueDeLaPartie(session);

    assert.deepEqual(vue, {
      phase: 'reponses',
      manche: 1,
      manches: 3,
      theme: session.theme,
      capitaine: { id: 0, prenom: 'Alice', teinte: 'or' },
      joueurs: [
        { id: 0, prenom: 'Alice', teinte: 'or' },
        { id: 1, prenom: 'Bruno', teinte: 'griotte' },
        { id: 2, prenom: 'Chloé', teinte: 'sapin' },
      ],
    });
    assert.deepEqual(numerosDansLaVue(vue), []);
  });

  it('au rangement, donne les joueurs dans l’ordre du capitaine, sans aucun numéro', () => {
    const session = ranger(auRangement(demarrer({ prenoms: prenoms(3), manches: 3 })), [2, 0, 1]);
    const vue = vueDeLaPartie(session);

    assert.deepEqual(vue, {
      phase: 'rangement',
      manche: 1,
      manches: 3,
      theme: session.theme,
      capitaine: { id: 0, prenom: 'Alice', teinte: 'or' },
      joueurs: [
        { id: 2, prenom: 'Chloé', teinte: 'sapin' },
        { id: 0, prenom: 'Alice', teinte: 'or' },
        { id: 1, prenom: 'Bruno', teinte: 'griotte' },
      ],
    });
    assert.deepEqual(numerosDansLaVue(vue), []);
  });

  it('ne laisse rien deviner des numéros dans l’ordre proposé au capitaine', () => {
    pourChaqueGraine((alea) => {
      const vue = vueDeLaPartie(auRangement(demarrer({ prenoms: prenoms(6) }, alea)));

      assert.equal(vue.phase, 'rangement');
      if (vue.phase === 'rangement') {
        assert.deepEqual(
          vue.joueurs.map((joueur) => joueur.id),
          [0, 1, 2, 3, 4, 5],
        );
      }
    });
  });

  it('à la révélation, dévoile les numéros dans l’ordre du capitaine, avec les points', () => {
    const rangement = auRangement(demarrer({ prenoms: prenoms(3), manches: 3 }));
    const juste = ordreJuste(rangement.numeros);
    const vue = vueDeLaPartie(reveler(rangement));

    assert.equal(vue.phase, 'revelation');
    if (vue.phase !== 'revelation') {
      return;
    }
    assert.deepEqual(
      vue.places.map((place) => place.id),
      juste,
    );
    assert.deepEqual(
      vue.places.map((place) => place.numero),
      juste.map((joueur) => rangement.numeros[joueur]),
    );
    assert.deepEqual(
      vue.places.map((place) => place.points),
      juste.map((joueur) => (joueur === 0 ? 3 : 1)),
    );
    assert.ok(vue.places.every((place) => place.bienPlace));
    assert.equal(vue.places.find((place) => place.id === 1)?.teinte, 'griotte');
    assert.equal(vue.bienPlaces, 3);
    assert.equal(vue.sansFaute, true);
    assert.equal(vue.bonus, 2);
    assert.equal(vue.derniere, false);
    assert.deepEqual(vue.capitaine, { id: 0, prenom: 'Alice', teinte: 'or' });
    assert.deepEqual(vue.capitaineSuivant, { id: 1, prenom: 'Bruno', teinte: 'griotte' });
  });

  it('à la dernière révélation, n’annonce plus de capitaine suivant', () => {
    let session = reveler(auRangement(demarrer({ prenoms: prenoms(3), manches: 3 })));
    session = reveler(auRangement(suivante(session)));
    const rangement = auRangement(suivante(session));
    const vue = vueDeLaPartie(reveler(rangement, ordreToutFaux(rangement)));

    assert.equal(vue.phase, 'revelation');
    if (vue.phase === 'revelation') {
      assert.equal(vue.derniere, true);
      assert.equal(vue.capitaineSuivant, null);
      assert.equal(vue.sansFaute, false);
      assert.equal(vue.bienPlaces, 0);
    }
  });

  it('à la fin, classe les joueurs par points puis dans l’ordre de la tablée', () => {
    const vue = vueDeLaPartie(jouerJusquALaFin(demarrer({ prenoms: prenoms(4), manches: 3 })));

    assert.deepEqual(vue, {
      phase: 'fin',
      manches: 3,
      joueurs: [
        { id: 0, prenom: 'Alice', teinte: 'or', bonnesPlaces: 3, points: 5, gagnant: true },
        { id: 1, prenom: 'Bruno', teinte: 'griotte', bonnesPlaces: 3, points: 5, gagnant: true },
        { id: 2, prenom: 'Chloé', teinte: 'sapin', bonnesPlaces: 3, points: 5, gagnant: true },
        { id: 3, prenom: 'David', teinte: 'givre', bonnesPlaces: 3, points: 3, gagnant: false },
      ],
      gagnants: ['Alice', 'Bruno', 'Chloé'],
    });
  });
});
