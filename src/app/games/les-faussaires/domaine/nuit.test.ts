import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pourChaqueGraine } from './aides-test';
import {
  fauxAnnonces,
  nuitSuivante,
  premiereNuit,
  tirerFaussaires,
  victimeDe,
  type FauxAnnonces,
} from './nuit';
import type { Nuit } from './types';

const campDe = (faussaires: readonly number[], id: number) =>
  faussaires.includes(id) ? 'faussaire' : 'honnete';

/** Une nuit passée où chacun a touché ce prénom, sans les télégrammes lus. */
const nuitPassee = (confiances: readonly (number | null)[]): Nuit => ({
  telegrammes: [],
  confiances,
});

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
      const nuit = nuitSuivante(4, [2], [], [nuitPassee([1, 0, 3, 0])], alea);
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
      const nuit = nuitSuivante(6, FAUSSAIRES, [], [nuitPassee([5, 0, 5, 5, 2, 0])], alea);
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
      const nuit = nuitSuivante(6, FAUSSAIRES, [], [nuitPassee([5, 3, 5, 5, 3, 0])], alea);
      const truques = nuit.telegrammes.filter(({ truque }) => truque);
      assert.deepEqual(
        truques.map(({ lecteur, par }) => [lecteur, par]),
        [[3, [1, 4]]],
      );
    });
  });

  it('truque quand même un honnête quand un faussaire a touché l’autre', () => {
    // Une partie enregistrée avant ce changement peut encore contenir un tel choix.
    pourChaqueGraine((alea) => {
      const passee = nuitPassee([5, 4, 5, 5, 1, 0]);
      const nuit = nuitSuivante(6, FAUSSAIRES, [], [passee], alea);
      const truques = nuit.telegrammes.filter(({ truque }) => truque);
      assert.ok(truques.length === 1 || truques.length === 2);
      assert.ok(truques.every(({ lecteur }) => !FAUSSAIRES.includes(lecteur)));
      assert.deepEqual(truques.flatMap(({ par }) => par).sort(), FAUSSAIRES);
    });
  });

  it('un faussaire démasqué ne lit plus de télégramme et n’en truque plus', () => {
    pourChaqueGraine((alea) => {
      const nuit = nuitSuivante(6, FAUSSAIRES, [1], [nuitPassee([5, 0, 5, 5, 2, 0])], alea);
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
      const nuit = nuitSuivante(6, FAUSSAIRES, [1, 0], [nuitPassee([5, 0, 5, 5, 0, 0])], alea);
      assert.ok(nuit.telegrammes.every(({ sujet }) => sujet !== 0 && sujet !== 1));
      const lu = nuit.telegrammes.find(({ lecteur }) => lecteur === 0);
      assert.equal(lu?.truque, true);
      assert.deepEqual(lu?.par, [4]);
    });
  });
});

describe('victimeDe', () => {
  it('garde l’honnête touché', () => {
    assert.equal(
      victimeDe(3, [1, 4], 6, () => 0.9),
      3,
    );
  });

  it('remplace le complice touché par un honnête, au hasard', () => {
    const vus = new Set<number>();
    pourChaqueGraine((alea) => vus.add(victimeDe(4, [1, 4], 6, alea)));
    assert.deepEqual([...vus].sort(), [0, 2, 3, 5]);
  });
});

describe('de qui parle le télégramme, nuit après nuit', () => {
  /** Trois nuits, deux joueurs désignés entre-temps : tout ce qu'une table peut lire. */
  function troisNuits(nombre: number, reveles: readonly number[], alea: () => number): Nuit[] {
    const faussaires = [1, 3];
    const confiances = Array.from({ length: nombre }, (_, id) => (id === 0 ? 2 : 0));
    const nuits: Nuit[] = [{ ...premiereNuit(nombre, faussaires, alea), confiances }];
    for (const jours of [1, 2]) {
      const nuit = nuitSuivante(nombre, faussaires, reveles.slice(0, jours), nuits, alea);
      nuits.push({ ...nuit, confiances });
    }
    return nuits;
  }

  for (const nombre of [4, 5, 6, 8, 10]) {
    it(`à ${nombre}, jamais deux fois de la même personne tant qu’il en reste une autre`, () => {
      pourChaqueGraine((alea) => {
        for (const reveles of [
          [0, 1],
          [1, 2],
        ]) {
          const nuits = troisNuits(nombre, reveles, alea);
          nuits.forEach(({ telegrammes }, rang) => {
            const inconnus = Array.from({ length: nombre }, (_, id) => id).filter(
              (id) => !reveles.slice(0, rang).includes(id),
            );
            for (const { lecteur, sujet } of telegrammes) {
              const dejaLus = nuits
                .slice(0, rang)
                .flatMap((nuit) => nuit.telegrammes)
                .filter((telegramme) => telegramme.lecteur === lecteur)
                .map((telegramme) => telegramme.sujet);
              const nouveaux = inconnus.filter((id) => id !== lecteur && !dejaLus.includes(id));
              assert.ok(sujet !== lecteur && inconnus.includes(sujet));
              assert.ok(nouveaux.length === 0 || nouveaux.includes(sujet));
            }
          });
        }
      });
    });
  }
});

describe('fauxAnnonces', () => {
  const nombreDeFaux = (nuit: Nuit): number =>
    nuit.telegrammes.filter(({ truque }) => truque).length;
  const annonceVraie = (annonce: FauxAnnonces | null, nuit: Nuit): boolean =>
    annonce === 'un' ? nombreDeFaux(nuit) === 1 : [1, 2].includes(nombreDeFaux(nuit));

  it('la première nuit, « un » à 4 et à 5, « un ou deux » à 6 et plus, quel que soit le tirage', () => {
    pourChaqueGraine((alea) => {
      for (let nombre = 4; nombre <= 10; nombre++) {
        const faussaires = tirerFaussaires(nombre, alea);
        const nuit = premiereNuit(nombre, faussaires, alea);
        const annonce = fauxAnnonces(nombre, faussaires, [nuit]);
        assert.equal(annonce, nombre <= 5 ? 'un' : 'un-ou-deux');
        assert.ok(annonceVraie(annonce, nuit));
      }
    });
  });

  it('ensuite, dépend du nombre de faussaires encore cachés, jamais de leurs choix', () => {
    pourChaqueGraine((alea) => {
      for (const nombre of [5, 6, 8]) {
        const faussaires = tirerFaussaires(nombre, alea);
        const [honnete, autre] = Array.from({ length: nombre }, (_, id) => id).filter(
          (id) => !faussaires.includes(id),
        );
        const debut = premiereNuit(nombre, faussaires, alea);
        // Deux victimes, la même victime deux fois, ou un complice touché.
        for (const cibles of [[honnete, autre], [honnete, honnete], [...faussaires].reverse()]) {
          const confiances = debut.confiances.map(
            (_, id) => cibles[faussaires.indexOf(id)] ?? null,
          );
          for (const [reveles, attendu] of [
            [[], 'un-ou-deux'],
            [[honnete], 'un-ou-deux'],
            [[faussaires[0]], 'un'],
          ] as const) {
            const nuits: Nuit[] = [{ ...debut, confiances }];
            nuits.push(nuitSuivante(nombre, faussaires, reveles, nuits, alea));
            assert.equal(fauxAnnonces(nombre, faussaires, nuits), attendu);
            assert.ok(annonceVraie(attendu, nuits[1]));
          }
        }
      }
    });
  });

  it('se tait quand une partie enregistrée avant n’a aucun faux cette nuit-là', () => {
    const nuit = premiereNuit(6, [1, 4], () => 0.5);
    const sansFaux = {
      ...nuit,
      telegrammes: nuit.telegrammes.map((telegramme) => ({ ...telegramme, truque: false })),
    };
    assert.equal(fauxAnnonces(6, [1, 4], [nuit, sansFaux]), null);
  });
});
