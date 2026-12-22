import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { arbitre, bilan, exAequo, prochainNonDemasque, vainqueur, voixDe } from './vote';

describe('le dépouillement', () => {
  it('compte les voix de chacun, sans celle d’un joueur qui ne vote pas', () => {
    assert.deepEqual(voixDe([1, 2, 1, null, 1, 2]), [0, 3, 2, 0, 0, 0]);
  });

  it('rend le joueur qui a le plus de voix, ou tous les ex æquo', () => {
    assert.deepEqual(exAequo([1, 2, 1, null, 1, 2]), [1]);
    assert.deepEqual(exAequo([1, 2, 1, 2, null, null]), [1, 2]);
  });
});

describe('qui parle, qui tranche', () => {
  it('fait le tour de la table en sautant un faussaire démasqué', () => {
    assert.equal(prochainNonDemasque(2, [], 6), 2);
    assert.equal(prochainNonDemasque(2, [2], 6), 3);
    assert.equal(prochainNonDemasque(5, [5], 6), 0);
  });

  it('confie une égalité qui dure à celui qui a parlé en premier', () => {
    assert.equal(arbitre(3, [1, 2], [], 6), 3);
  });

  it('passe au suivant s’il est lui-même ex æquo ou démasqué', () => {
    assert.equal(arbitre(1, [1, 2], [], 6), 3);
    assert.equal(arbitre(1, [1, 2], [3], 6), 4);
  });

  it('garde celui qui a parlé en premier quand toute la table est ex æquo', () => {
    assert.equal(arbitre(4, [0, 1, 2, 3, 4, 5], [], 6), 4);
  });
});

describe('la fin de la partie', () => {
  const FAUSSAIRES = [1, 4];

  it('compte les faussaires démasqués et les erreurs', () => {
    assert.deepEqual(bilan(FAUSSAIRES, [0, 4]), { demasques: 1, erreurs: 1 });
  });

  it('continue tant qu’aucun camp n’a gagné', () => {
    assert.equal(vainqueur(FAUSSAIRES, [], 2), null);
    assert.equal(vainqueur(FAUSSAIRES, [4], 2), null);
    assert.equal(vainqueur(FAUSSAIRES, [0, 4], 2), null);
  });

  it('donne la victoire aux honnêtes au second faussaire démasqué', () => {
    assert.equal(vainqueur(FAUSSAIRES, [4, 1], 2), 'honnete');
    assert.equal(vainqueur(FAUSSAIRES, [0, 4, 1], 2), 'honnete');
  });

  it('donne la victoire aux faussaires à la seconde erreur', () => {
    assert.equal(vainqueur(FAUSSAIRES, [0, 2], 2), 'faussaire');
    assert.equal(vainqueur(FAUSSAIRES, [0, 4, 2], 2), 'faussaire');
  });

  it('avec un seul faussaire et une seule accusation, le premier désigné décide de tout', () => {
    assert.equal(vainqueur([2], [], 1), null);
    assert.equal(vainqueur([2], [2], 1), 'honnete');
    assert.equal(vainqueur([2], [0], 1), 'faussaire');
  });
});
