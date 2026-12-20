import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { dureeDuSon } from '../../../core/son/sons';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../domaine/toucher';
import {
  DUREE_DU_ROULEMENT_EN_MS,
  dureeDuRoulement,
  motifDuLancer,
  mouvementReduit,
  sonDuLancer,
} from './lancer-du-de';

describe('le lancer du dé', () => {
  it('roule quelques centaines de millisecondes, moins que le délai d’un double toucher', () => {
    assert.ok(DUREE_DU_ROULEMENT_EN_MS >= 200, String(DUREE_DU_ROULEMENT_EN_MS));
    // Un toucher sur « Coup joué » ou « Relancer » pendant que le dé roule est encore ignoré.
    assert.ok(DUREE_DU_ROULEMENT_EN_MS <= DELAI_ENTRE_DEUX_TOUCHERS);
  });

  it('ne roule pas quand le joueur demande moins d’animations, ni quand on ne sait pas', () => {
    assert.equal(dureeDuRoulement(false), DUREE_DU_ROULEMENT_EN_MS);
    assert.equal(dureeDuRoulement(true), 0);
    assert.equal(dureeDuRoulement(null), 0);
  });

  it('lit la préférence « moins d’animations » du navigateur', () => {
    const fenetre = (reduit: boolean) => ({
      matchMedia: (requete: string) =>
        ({ matches: requete === '(prefers-reduced-motion: reduce)' && reduit }) as MediaQueryList,
    });

    assert.equal(mouvementReduit(fenetre(true)), true);
    assert.equal(mouvementReduit(fenetre(false)), false);
    assert.equal(mouvementReduit(null), null);
    assert.equal(mouvementReduit({}), null);
  });

  it('fait rouler le dé à l’oreille le temps de l’animation, sauf sons coupés', () => {
    const son = sonDuLancer(true);

    assert.ok(son !== null && son.length >= 3);
    assert.ok(dureeDuSon(son) <= DUREE_DU_ROULEMENT_EN_MS, String(dureeDuSon(son)));
    for (const note of son) {
      assert.ok(note.volume > 0 && note.volume <= 1);
    }
    assert.equal(sonDuLancer(false), null);
  });

  it('fait vibrer le téléphone au lancer, sauf vibrations coupées', () => {
    const motif = motifDuLancer(true);

    assert.ok(motif !== null && motif.length > 0);
    assert.ok(motif.every((duree) => Number.isInteger(duree) && duree > 0));
    assert.equal(motifDuLancer(false), null);
  });
});
