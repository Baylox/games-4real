import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pourChaqueGraine } from './aides-test';
import { nuitSuivante, premiereNuit, tirerFaussaires } from './nuit';
import type { Nuit } from './types';

const campDe = (faussaires: readonly number[], id: number) =>
  faussaires.includes(id) ? 'faussaire' : 'honnete';

/** Chaque télégramme dit vrai, sauf s'il est truqué ; un truqué dit toujours le contraire. */
function verifierLesTextes(nuit: Nuit, faussaires: readonly number[]): void {
  for (const { sujet, dit, truque } of nuit.telegrammes) {
    assert.equal(dit === campDe(faussaires, sujet), !truque);
  }
}

describe('tirerFaussaires', () => {
  it('tire toujours deux joueurs différents, dans l’ordre de la tablée', () => {
    pourChaqueGraine((alea) => {
      for (let nombre = 6; nombre <= 10; nombre++) {
        const [un, deux, ...reste] = tirerFaussaires(nombre, alea);
        assert.equal(reste.length, 0);
        assert.ok(un >= 0 && un < deux && deux < nombre);
      }
    });
  });
});

describe('à une petite table', () => {
  it('tire un seul faussaire à 4, deux à 5', () => {
    pourChaqueGraine((alea) => {
      assert.equal(tirerFaussaires(4, alea).length, 1);
      assert.equal(new Set(tirerFaussaires(5, alea)).size, 2);
    });
  });

  it('la première nuit, un seul télégramme est faux, chez un honnête', () => {
    pourChaqueGraine((alea) => {
      for (const nombre of [4, 5]) {
        const faussaires = tirerFaussaires(nombre, alea);
        const nuit = premiereNuit(nombre, faussaires, alea);
        const truques = nuit.telegrammes.filter(({ truque }) => truque);
        assert.equal(truques.length, 1);
        assert.ok(!faussaires.includes(truques[0].lecteur));
        assert.ok(nuit.telegrammes.every(({ lecteur, sujet }) => sujet !== lecteur));
        verifierLesTextes(nuit, faussaires);
      }
    });
  });

  it('à 4, la seconde nuit, le télégramme de l’honnête touché est faux, et lui seul', () => {
    pourChaqueGraine((alea) => {
      const nuit = nuitSuivante(4, [2], [], [1, 0, 3, 0], alea);
      assert.deepEqual(
        nuit.telegrammes.filter(({ truque }) => truque).map(({ lecteur, par }) => [lecteur, par]),
        [[3, [2]]],
      );
      verifierLesTextes(nuit, [2]);
    });
  });
});

describe('premiereNuit', () => {
  it('donne à chacun un télégramme qui parle d’un autre que lui', () => {
    pourChaqueGraine((alea) => {
      for (let nombre = 6; nombre <= 10; nombre++) {
        const { telegrammes } = premiereNuit(nombre, tirerFaussaires(nombre, alea), alea);
        assert.deepEqual(
          telegrammes.map((telegramme) => telegramme.lecteur),
          Array.from({ length: nombre }, (_, id) => id),
        );
        assert.ok(telegrammes.every(({ lecteur, sujet }) => sujet !== lecteur));
      }
    });
  });

  it('truque un ou deux télégrammes d’honnêtes, sans auteur, et dit vrai partout ailleurs', () => {
    pourChaqueGraine((alea) => {
      const faussaires = tirerFaussaires(8, alea);
      const nuit = premiereNuit(8, faussaires, alea);
      const truques = nuit.telegrammes.filter((telegramme) => telegramme.truque);
      assert.ok(truques.length === 1 || truques.length === 2);
      assert.ok(truques.every(({ lecteur }) => !faussaires.includes(lecteur)));
      assert.ok(nuit.telegrammes.every(({ par }) => par.length === 0));
      verifierLesTextes(nuit, faussaires);
    });
  });

  it('truque plus souvent un seul télégramme à une petite table qu’à une grande', () => {
    const partDUnSeul = (nombre: number): number => {
      let seuls = 0;
      let total = 0;
      pourChaqueGraine((alea) => {
        const nuit = premiereNuit(nombre, tirerFaussaires(nombre, alea), alea);
        seuls += nuit.telegrammes.filter(({ truque }) => truque).length === 1 ? 1 : 0;
        total += 1;
      });
      return seuls / total;
    };
    for (const [nombre, attendu] of [
      [6, 0.8],
      [7, 0.75],
      [8, 0.55],
      [9, 0.45],
      [10, 0.25],
    ]) {
      assert.ok(Math.abs(partDUnSeul(nombre) - attendu) < 0.09, `à ${nombre} joueurs`);
    }
  });

  it('parle de tout le monde à peu près autant : personne n’est cité plus de trois fois', () => {
    pourChaqueGraine((alea) => {
      const { telegrammes } = premiereNuit(8, tirerFaussaires(8, alea), alea);
      const citations = Array.from(
        { length: 8 },
        (_, id) => telegrammes.filter(({ sujet }) => sujet === id).length,
      );
      assert.ok(Math.max(...citations) <= 3);
    });
  });

  it('commence sans confiance accordée', () => {
    const { confiances } = premiereNuit(6, [0, 1], () => 0.5);
    assert.deepEqual(confiances, [null, null, null, null, null, null]);
  });
});

describe('nuitSuivante', () => {
  const FAUSSAIRES = [1, 4];

  it('truque les télégrammes des prénoms touchés par les faussaires, et seulement ceux-là', () => {
    pourChaqueGraine((alea) => {
      const nuit = nuitSuivante(6, FAUSSAIRES, [], [5, 0, 5, 5, 2, 0], alea);
      assert.deepEqual(
        nuit.telegrammes.filter(({ truque }) => truque).map(({ lecteur, par }) => [lecteur, par]),
        [
          [0, [1]],
          [2, [4]],
        ],
      );
      verifierLesTextes(nuit, FAUSSAIRES);
    });
  });

  it('ne truque qu’un télégramme quand les deux faussaires visent le même honnête', () => {
    pourChaqueGraine((alea) => {
      const nuit = nuitSuivante(6, FAUSSAIRES, [], [5, 3, 5, 5, 3, 0], alea);
      const truques = nuit.telegrammes.filter(({ truque }) => truque);
      assert.deepEqual(
        truques.map(({ lecteur, par }) => [lecteur, par]),
        [[3, [1, 4]]],
      );
    });
  });

  it('ne truque rien quand un faussaire touche le prénom de l’autre', () => {
    pourChaqueGraine((alea) => {
      const nuit = nuitSuivante(6, FAUSSAIRES, [], [5, 4, 5, 5, 1, 0], alea);
      assert.ok(nuit.telegrammes.every(({ truque }) => !truque));
    });
  });

  it('un faussaire démasqué ne lit plus de télégramme et n’en truque plus', () => {
    pourChaqueGraine((alea) => {
      const nuit = nuitSuivante(6, FAUSSAIRES, [1], [5, 0, 5, 5, 2, 0], alea);
      assert.deepEqual(
        nuit.telegrammes.map(({ lecteur }) => lecteur),
        [0, 2, 3, 4, 5],
      );
      assert.deepEqual(
        nuit.telegrammes.filter(({ truque }) => truque).map(({ lecteur }) => lecteur),
        [2],
      );
    });
  });

  it('ne parle plus d’un joueur dont le camp est connu ; un honnête désigné lit toujours le sien', () => {
    pourChaqueGraine((alea) => {
      const nuit = nuitSuivante(6, FAUSSAIRES, [1, 0], [5, 0, 5, 5, 0, 0], alea);
      assert.ok(nuit.telegrammes.every(({ sujet }) => sujet !== 0 && sujet !== 1));
      const lu = nuit.telegrammes.find(({ lecteur }) => lecteur === 0);
      assert.equal(lu?.truque, true);
      assert.deepEqual(lu?.par, [4]);
    });
  });
});
