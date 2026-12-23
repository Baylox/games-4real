import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, pourChaqueGraine } from './aides-test';
import { memePaire, sontDuMemeCamp, tirerNouveaux, tirerTuyau, tirerVoleurs } from './tirage';
import type { Paire } from './types';

describe('les voleurs', () => {
  it('sont tirés sans doublon, dans l’ordre de la tablée, et chacun peut l’être', () => {
    const vus = new Set<number>();
    pourChaqueGraine((alea) => {
      const voleurs = tirerVoleurs(7, 3, alea);
      assert.equal(new Set(voleurs).size, 3);
      assert.deepEqual(
        voleurs,
        [...voleurs].sort((a, b) => a - b),
      );
      voleurs.forEach((voleur) => vus.add(voleur));
    });
    assert.deepEqual([...vus].sort(), [0, 1, 2, 3, 4, 5, 6]);
  });
});

describe('le tuyau', () => {
  const VOLEURS = [1, 4];

  it('est toujours vrai, et ne parle jamais de celui qui écoute', () => {
    pourChaqueGraine((alea) => {
      const { paire, memeCamp } = tirerTuyau(VOLEURS, 5, 2, [], [], alea);
      assert.ok(paire[0] < paire[1] && paire[1] < 5);
      assert.equal(paire.includes(2), false);
      assert.equal(memeCamp, sontDuMemeCamp(VOLEURS, paire));
    });
  });

  it('ne reprend jamais une paire déjà sortie', () => {
    const sorties: Paire[] = [
      [0, 1],
      [0, 3],
      [3, 4],
      [1, 4],
    ];
    pourChaqueGraine((alea) => {
      const { paire } = tirerTuyau(VOLEURS, 5, 2, sorties, [], alea);
      assert.equal(
        sorties.some((sortie) => memePaire(sortie, paire)),
        false,
      );
    });
  });

  it('s’il n’en reste aucune neuve, reprend une paire que la table n’a jamais entendue', () => {
    const racontees: Paire[] = [
      [0, 1],
      [0, 3],
      [3, 4],
    ];
    const donnees: Paire[] = [
      [0, 4],
      [1, 3],
      [1, 4],
    ];
    pourChaqueGraine((alea) => {
      const { paire } = tirerTuyau(VOLEURS, 5, 2, racontees, donnees, alea);
      assert.ok(donnees.some((donnee) => memePaire(donnee, paire)));
      const [, , reste] = donnees;
      const dernier = tirerTuyau(VOLEURS, 5, 2, racontees, donnees.slice(0, 2), alea);
      assert.ok(memePaire(dernier.paire, reste), 'une paire neuve passe d’abord');
    });
  });

  it('peut parler à toute la table : personne n’est écarté', () => {
    const cites = new Set<number>();
    pourChaqueGraine((alea) =>
      tirerTuyau([0, 1, 2], 7, null, [], [], alea).paire.forEach((id) => cites.add(id)),
    );
    assert.equal(cites.size, 7);
  });

  it('dit « même camp » pour deux voleurs comme pour deux innocents', () => {
    assert.equal(sontDuMemeCamp(VOLEURS, [1, 4]), true);
    assert.equal(sontDuMemeCamp(VOLEURS, [0, 2]), true);
    assert.equal(sontDuMemeCamp(VOLEURS, [0, 1]), false);
  });

  it('reconnaît une paire dans les deux sens', () => {
    assert.equal(memePaire([1, 2], [2, 1]), true);
    assert.equal(memePaire([1, 2], [1, 3]), false);
  });
});

describe('tirerNouveaux', () => {
  it('sert d’abord ce qui n’est pas encore passé, sans doublon', () => {
    pourChaqueGraine((alea) => {
      const tirage = tirerNouveaux(['a', 'b', 'c', 'd'], ['a', 'b'], 3, alea);
      assert.equal(new Set(tirage).size, 3);
      assert.ok(tirage.includes('c') && tirage.includes('d'));
    });
  });

  it('refuse une liste trop courte', () => {
    assert.throws(
      () => tirerNouveaux(['a'], [], 2, Math.random),
      erreurDeCode('LISTE_TROP_COURTE'),
    );
  });
});
