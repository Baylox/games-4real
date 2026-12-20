import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  aDepasseLaCible,
  DUREE_VISIBLE_EN_MS,
  dureeVisibleEnMs,
  ecartALaCible,
  estPile,
  mesurer,
} from './temps';
import { configuration } from './aides-test';

describe('le chrono', () => {
  const DEPART = 123_456.789;

  it('reste visible 3 secondes après le départ', () => {
    assert.equal(DUREE_VISIBLE_EN_MS, 3_000);
  });

  it('reste visible 3 secondes sans l’option « Sans repère », et pas du tout avec', () => {
    assert.equal(dureeVisibleEnMs(configuration()), 3_000);
    assert.equal(dureeVisibleEnMs(configuration({ sansRepere: false })), 3_000);
    assert.equal(dureeVisibleEnMs(configuration({ sansRepere: true })), 0);
  });

  it('mesure le temps de l’essai au centième de seconde, arrondi au plus près', () => {
    assert.equal(mesurer(DEPART, DEPART + 9_620), 962);
    assert.equal(mesurer(DEPART, DEPART + 10_414), 1_041);
    assert.equal(mesurer(DEPART, DEPART + 10_076), 1_008);
    assert.equal(mesurer(DEPART, DEPART + 4), 0);
  });

  it('ne rend jamais un temps négatif, même si l’horloge a reculé', () => {
    assert.equal(mesurer(DEPART, DEPART - 500), 0);
  });
});

describe('l’écart à la cible', () => {
  it('se compte en centièmes, dans un sens comme dans l’autre', () => {
    // L'exemple des règles : cible 10 secondes.
    assert.equal(ecartALaCible(962, 10), 38);
    assert.equal(ecartALaCible(1_041, 10), 41);
    assert.equal(ecartALaCible(1_008, 10), 8);
    assert.equal(ecartALaCible(1_500, 15), 0);
  });

  it('fait un « pile » à moins d’un centième d’écart', () => {
    assert.equal(estPile(0), true);
    assert.equal(estPile(1), false);
    assert.equal(estPile(38), false);
  });

  it('dit si un temps a dépassé la cible : pile sur la cible, ce n’est pas dépasser', () => {
    assert.equal(aDepasseLaCible(1_005, 10), true);
    assert.equal(aDepasseLaCible(1_001, 10), true);
    assert.equal(aDepasseLaCible(1_000, 10), false);
    assert.equal(aDepasseLaCible(980, 10), false);
  });
});
