import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleStockee,
  creerStockage,
  creerStockageEnMemoire,
  creerStockageNavigateur,
  type ZoneStockage,
} from './stockage';

const estNombre = (valeur: unknown): valeur is number => typeof valeur === 'number';

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

function zoneEspionne(): ZoneStockage & { readonly contenu: Map<string, string> } {
  const contenu = new Map<string, string>();
  return {
    contenu,
    getItem: (cle) => contenu.get(cle) ?? null,
    setItem: (cle, valeur) => void contenu.set(cle, valeur),
    removeItem: (cle) => void contenu.delete(cle),
  };
}

function zoneQuiEchoue(): ZoneStockage {
  const echec = (): never => {
    throw new Error('QuotaExceededError');
  };
  return { getItem: echec, setItem: echec, removeItem: echec };
}

describe('stockage', () => {
  it('renvoie la valeur par défaut pour une clé jamais écrite', () => {
    const stockage = creerStockageEnMemoire();
    assert.equal(stockage.lire('compteur', 7, estNombre), 7);
  });

  it('relit une valeur écrite puis renvoie la valeur par défaut après suppression', () => {
    const stockage = creerStockageEnMemoire();
    assert.equal(stockage.ecrire('prenoms', ['Alice', 'Bruno']), true);
    assert.deepEqual(stockage.lire('prenoms', [], estListeDeTextes), ['Alice', 'Bruno']);
    stockage.supprimer('prenoms');
    assert.deepEqual(stockage.lire('prenoms', [], estListeDeTextes), []);
  });

  it('stocke une copie : modifier la valeur écrite ou relue ne change pas ce qui est stocké', () => {
    const stockage = creerStockageEnMemoire();
    const prenoms = ['Alice'];
    stockage.ecrire('prenoms', prenoms);
    prenoms.push('Bruno');
    stockage.lire('prenoms', [], estListeDeTextes).push('Chloé');
    assert.deepEqual(stockage.lire('prenoms', [], estListeDeTextes), ['Alice']);
  });

  it('préfixe et versionne les clés réellement écrites', () => {
    const zone = zoneEspionne();
    creerStockage(zone).ecrire('joueurs', ['Alice']);
    assert.deepEqual([...zone.contenu.keys()], [cleStockee('joueurs')]);
    assert.equal(cleStockee('joueurs'), 'games-4real:v1:joueurs');
  });

  it('renvoie la valeur par défaut si le JSON stocké est corrompu', () => {
    const zone = zoneEspionne();
    zone.contenu.set(cleStockee('prenoms'), '["Alice", ');
    assert.deepEqual(creerStockage(zone).lire('prenoms', ['défaut'], estListeDeTextes), ['défaut']);
  });

  it('renvoie la valeur par défaut si la valeur stockée n’a pas la forme attendue', () => {
    const zone = zoneEspionne();
    const stockage = creerStockage(zone);
    for (const brut of ['{"a":1}', '42', 'null', '["Alice", 3]']) {
      zone.contenu.set(cleStockee('prenoms'), brut);
      assert.deepEqual(stockage.lire('prenoms', [], estListeDeTextes), [], brut);
    }
  });

  it('ne lève jamais d’exception quand le navigateur refuse l’accès (navigation privée, quota)', () => {
    const stockage = creerStockage(zoneQuiEchoue());
    assert.equal(stockage.lire('compteur', 3, estNombre), 3);
    assert.equal(stockage.ecrire('compteur', 4), false);
    assert.doesNotThrow(() => stockage.supprimer('compteur'));
  });

  it('refuse d’écrire une valeur non sérialisable sans lever d’exception', () => {
    const stockage = creerStockageEnMemoire();
    const cyclique: Record<string, unknown> = {};
    cyclique['moi'] = cyclique;
    assert.equal(stockage.ecrire('cyclique', cyclique), false);
  });

  describe('creerStockageNavigateur', () => {
    it('utilise la zone du navigateur quand elle est disponible', () => {
      const zone = zoneEspionne();
      creerStockageNavigateur(() => zone).ecrire('compteur', 1);
      assert.equal(zone.contenu.get(cleStockee('compteur')), '1');
    });

    it('se replie sur un stockage en mémoire si localStorage est absent ou inaccessible', () => {
      const sansZone = creerStockageNavigateur(() => undefined);
      const zoneInterdite = creerStockageNavigateur(() => {
        throw new Error('SecurityError');
      });
      for (const stockage of [sansZone, zoneInterdite]) {
        assert.equal(stockage.ecrire('compteur', 5), true);
        assert.equal(stockage.lire('compteur', 0, estNombre), 5);
      }
    });
  });

  it('utilise le localStorage global par défaut', () => {
    const zone = zoneEspionne();
    const descripteur = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { value: zone, configurable: true });
    try {
      creerStockageNavigateur().ecrire('joueurs', ['Alice']);
    } finally {
      if (descripteur === undefined) {
        Reflect.deleteProperty(globalThis, 'localStorage');
      } else {
        Object.defineProperty(globalThis, 'localStorage', descripteur);
      }
    }
    assert.equal(zone.contenu.get('games-4real:v1:joueurs'), '["Alice"]');
  });
});
