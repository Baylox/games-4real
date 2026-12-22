import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pourChaqueGraine } from './aides-test';
import {
  compterLesPlis,
  CONTRATS,
  contratsRemplis,
  estRempli,
  PLIS_PAR_MANCHE,
  tirerOffres,
  voisinDe,
} from './contrats';
import type { Contrat } from './types';

/** À quatre : 0 en ramasse deux, 1 un, 2 un, 3 deux dont le dernier. */
const PLIS = [0, 0, 3, 2, 1, 3];

describe('les contrats', () => {
  it('sont huit, pour six plis', () => {
    assert.equal(CONTRATS.length, 8);
    assert.equal(new Set(CONTRATS).size, 8);
    assert.equal(PLIS_PAR_MANCHE, 6);
  });

  it('comptent les plis de chacun', () => {
    assert.deepEqual(compterLesPlis(PLIS, 4), [2, 1, 1, 2]);
    assert.deepEqual(compterLesPlis([], 3), [0, 0, 0]);
  });

  it('appellent voisin celui qui joue juste après, le dernier de la tablée comprise', () => {
    assert.deepEqual([voisinDe(0, 4), voisinDe(3, 4)], [1, 0]);
  });

  const remplis = (contrat: Contrat, plis: readonly number[], nombre: number): number[] =>
    Array.from({ length: nombre }, (_, id) => id).filter((id) =>
      estRempli(contrat, id, plis, nombre),
    );

  it('Le discret : zéro ou un pli', () => {
    assert.deepEqual(remplis('discret', PLIS, 4), [1, 2]);
    assert.deepEqual(remplis('discret', [0, 0, 0, 0, 0, 0], 3), [1, 2]);
  });

  it('La paire : exactement deux plis', () => {
    assert.deepEqual(remplis('paire', PLIS, 4), [0, 3]);
    assert.deepEqual(remplis('paire', [0, 0, 0, 1, 1, 2], 3), [1]);
  });

  it('Le gourmand : personne n’en a plus, les ex æquo comptent', () => {
    assert.deepEqual(remplis('gourmand', PLIS, 4), [0, 3]);
    assert.deepEqual(remplis('gourmand', [0, 0, 0, 1, 1, 2], 3), [0]);
  });

  it('Le dernier : le dernier pli', () => {
    assert.deepEqual(remplis('dernier', PLIS, 4), [3]);
  });

  it('Le doublé : deux plis de suite, à n’importe quel moment', () => {
    assert.deepEqual(remplis('double', PLIS, 4), [0]);
    assert.deepEqual(remplis('double', [0, 1, 0, 1, 2, 2], 3), [2]);
    assert.deepEqual(remplis('double', [0, 1, 2, 0, 1, 2], 3), []);
  });

  it('Le suiveur : moins de plis que le voisin, pas autant', () => {
    assert.deepEqual(remplis('suiveur', PLIS, 4), [2]);
    assert.deepEqual(remplis('suiveur', [1, 1, 1, 2, 2, 2], 3), [0]);
  });

  it('Le généreux : le voisin a au moins deux plis', () => {
    assert.deepEqual(remplis('genereux', PLIS, 4), [2, 3]);
  });

  it('Le jumeau : au moins un pli, et autant qu’un autre', () => {
    assert.deepEqual(remplis('jumeau', PLIS, 4), [0, 1, 2, 3]);
    assert.deepEqual(remplis('jumeau', [0, 0, 0, 0, 1, 1], 4), []);
  });

  it('laissent toujours au moins un contrat rempli à chacun : on a toujours quoi accuser', () => {
    for (const nombre of [3, 4, 5]) {
      for (let code = 0; code < nombre ** PLIS_PAR_MANCHE; code += 1) {
        const plis = Array.from(
          { length: PLIS_PAR_MANCHE },
          (_, rang) => Math.floor(code / nombre ** rang) % nombre,
        );
        for (let joueur = 0; joueur < nombre; joueur += 1) {
          if (contratsRemplis(joueur, plis, nombre).length === 0) {
            assert.fail(`${nombre} joueurs, plis ${plis.join()}, joueur ${joueur}`);
          }
        }
      }
    }
  });

  it('listent les contrats remplis d’un joueur dans l’ordre de la liste publique', () => {
    assert.deepEqual(contratsRemplis(3, PLIS, 4), [
      'paire',
      'gourmand',
      'dernier',
      'genereux',
      'jumeau',
    ]);
  });
});

describe('les offres', () => {
  it('donnent à chacun deux contrats différents', () => {
    pourChaqueGraine((alea) => {
      const offres = tirerOffres(5, alea);
      assert.equal(offres.length, 5);
      for (const [un, deux] of offres) {
        assert.notEqual(un, deux);
        assert.ok(CONTRATS.includes(un) && CONTRATS.includes(deux));
      }
    });
  });

  it('tirent tous les contrats aussi souvent, à chaque place', () => {
    const vus = [new Map<Contrat, number>(), new Map<Contrat, number>()];
    pourChaqueGraine((alea) => {
      for (const offre of tirerOffres(5, alea)) {
        offre.forEach((contrat, place) => {
          vus[place].set(contrat, (vus[place].get(contrat) ?? 0) + 1);
        });
      }
    });
    for (const place of vus) {
      for (const contrat of CONTRATS) {
        const part = (place.get(contrat) ?? 0) / 1_500;
        assert.ok(part > 0.09 && part < 0.16, `${contrat} : ${part}`);
      }
    }
  });
});
