import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { reponseJuste, resoudreDevinette } from './devinette';
import { construirePartie, copieProfonde, erreurDeCode } from './aides-test';
import type { Role } from './types';

const ROLES: readonly Role[] = ['civil', 'civil', 'intrus', 'civil', 'sans-mot'];

function enAttente(elimines: readonly number[]) {
  return construirePartie({ roles: ROLES, elimines, statut: 'attente-devinette' });
}

describe('resoudreDevinette', () => {
  it('fait gagner seul le joueur sans mot s’il a deviné le mot des civils', () => {
    const suivante = resoudreDevinette(enAttente([4]), true);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'sans-mot');
  });

  it('fait gagner le joueur sans mot même si les intrus étaient déjà tous éliminés', () => {
    const suivante = resoudreDevinette(enAttente([2, 4]), true);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'sans-mot');
  });

  it('reprend la partie normalement en cas d’échec s’il reste des intrus', () => {
    const suivante = resoudreDevinette(enAttente([4]), false);
    assert.equal(suivante.statut, 'en-cours');
    assert.equal(suivante.vainqueur, null);
  });

  it('fait gagner les civils en cas d’échec si tous les intrus sont déjà éliminés', () => {
    const suivante = resoudreDevinette(enAttente([2, 4]), false);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'civils');
  });

  it('fait gagner seul le joueur sans mot en jeu quand le dernier intrus rate sa devinette face au dernier civil', () => {
    const partie = construirePartie({
      roles: ROLES,
      elimines: [0, 1, 2],
      statut: 'attente-devinette',
    });
    const suivante = resoudreDevinette(partie, false);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'sans-mot');
  });

  it('fait gagner les intrus encore en jeu quand un autre intrus rate sa devinette face au dernier civil', () => {
    const partie = construirePartie({
      roles: ['civil', 'intrus', 'civil', 'intrus', 'sans-mot', 'civil'],
      elimines: [0, 2, 1],
      statut: 'attente-devinette',
    });
    const suivante = resoudreDevinette(partie, false);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'intrus');
  });

  it('laisse les joueurs et les éliminations inchangés', () => {
    const partie = enAttente([0, 4]);
    for (const devinee of [true, false]) {
      const suivante = resoudreDevinette(partie, devinee);
      assert.deepEqual(suivante.joueurs, partie.joueurs);
      assert.deepEqual(suivante.eliminations, partie.eliminations);
      assert.deepEqual(suivante.paire, partie.paire);
    }
  });

  it('renvoie une nouvelle partie sans modifier celle reçue', () => {
    const partie = enAttente([4]);
    const avant = copieProfonde(partie);
    const suivante = resoudreDevinette(partie, true);
    assert.notEqual(suivante, partie);
    assert.deepEqual(partie, avant);
  });

  it('refuse une devinette quand aucune n’est attendue', () => {
    const enCours = construirePartie({ roles: ROLES });
    const terminee = construirePartie({ roles: ROLES, elimines: [2, 4], statut: 'terminee', vainqueur: 'civils' });
    for (const partie of [enCours, terminee]) {
      for (const devinee of [true, false]) {
        assert.throws(() => resoudreDevinette(partie, devinee), erreurDeCode('AUCUNE_DEVINETTE_EN_ATTENTE'));
      }
    }
  });

  it('compte le provocateur comme un civil quand la devinette échoue', () => {
    const roles: readonly Role[] = ['civil', 'dindon', 'intrus', 'civil', 'sans-mot', 'civil'];
    const civils = resoudreDevinette(construirePartie({ roles, elimines: [2, 4], statut: 'attente-devinette' }), false);
    assert.equal(civils.vainqueur, 'civils');
    const enCours = resoudreDevinette(construirePartie({ roles, elimines: [0, 3, 4], statut: 'attente-devinette' }), false);
    assert.equal(enCours.statut, 'en-cours');
  });
});

describe('resoudreDevinette, dernière chance d’un intrus éliminé', () => {
  const UN_INTRUS: readonly Role[] = ['civil', 'civil', 'intrus', 'civil', 'civil'];
  const DEUX_INTRUS: readonly Role[] = ['intrus', 'civil', 'civil', 'intrus', 'civil', 'civil'];

  it('fait gagner le camp des intrus si l’intrus éliminé a deviné le mot des civils', () => {
    const partie = construirePartie({ roles: UN_INTRUS, elimines: [2], statut: 'attente-devinette' });
    const suivante = resoudreDevinette(partie, true);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'intrus');
  });

  it('fait gagner les civils si le dernier intrus n’a pas deviné', () => {
    const partie = construirePartie({ roles: UN_INTRUS, elimines: [2], statut: 'attente-devinette' });
    const suivante = resoudreDevinette(partie, false);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'civils');
  });

  it('reprend la partie en cas d’échec s’il reste un autre intrus', () => {
    const partie = construirePartie({ roles: DEUX_INTRUS, elimines: [0], statut: 'attente-devinette' });
    const suivante = resoudreDevinette(partie, false);
    assert.equal(suivante.statut, 'en-cours');
    assert.equal(suivante.vainqueur, null);
  });

  it('reprend la partie en cas d’échec tant que le joueur sans mot est en jeu', () => {
    const partie = construirePartie({ roles: ROLES, elimines: [2], statut: 'attente-devinette' });
    const suivante = resoudreDevinette(partie, false);
    assert.equal(suivante.statut, 'en-cours');
    assert.equal(suivante.vainqueur, null);
  });

  it('attribue la devinette au dernier éliminé : l’intrus, même après le joueur sans mot', () => {
    const partie = construirePartie({ roles: ROLES, elimines: [4, 2], statut: 'attente-devinette' });
    assert.equal(resoudreDevinette(partie, true).vainqueur, 'intrus');
  });

  it('attribue la devinette au dernier éliminé : le joueur sans mot, même après un intrus', () => {
    const partie = construirePartie({ roles: ROLES, elimines: [2, 4], statut: 'attente-devinette' });
    assert.equal(resoudreDevinette(partie, true).vainqueur, 'sans-mot');
  });
});

describe('reponseJuste, comparaison du mot écrit avec le mot des civils', () => {
  it('accepte le mot exact', () => {
    assert.equal(reponseJuste('Sapin', 'Sapin'), true);
  });

  it('ne tient pas compte des majuscules', () => {
    assert.equal(reponseJuste('sapin', 'Sapin'), true);
    assert.equal(reponseJuste('SAPIN', 'Sapin'), true);
    assert.equal(reponseJuste('bûche', 'Bûche'), true);
    assert.equal(reponseJuste('ÉTOILE', 'Étoile'), true);
  });

  it('ne tient pas compte des espaces, autour du mot comme à l’intérieur', () => {
    assert.equal(reponseJuste('  sapin ', 'Sapin'), true);
    assert.equal(reponseJuste('pèrenoël', 'Père Noël'), true);
    assert.equal(reponseJuste('père  noël', 'Père Noël'), true);
    assert.equal(reponseJuste('sa pin', 'Sapin'), true);
    assert.equal(reponseJuste('père\u00a0noël', 'Père Noël'), true);
  });

  it('accepte l’apostrophe droite pour un mot à apostrophe typographique', () => {
    assert.equal(reponseJuste("Boucle d'or", 'Boucle d’or'), true);
    assert.equal(reponseJuste("l'empire", 'L’Empire'), true);
  });

  it('accepte l’apostrophe typographique pour un mot à apostrophe droite', () => {
    assert.equal(reponseJuste('Calendrier de l’Avent', "Calendrier de l'Avent"), true);
    assert.equal(reponseJuste('rubik’s cube', "Rubik's Cube"), true);
  });

  it('accepte l’apostrophe modificative « ʼ » comme les deux autres', () => {
    assert.equal(reponseJuste('Jeu de lʼoie', "Jeu de l'oie"), true);
    assert.equal(reponseJuste('Boucle dʼor', 'Boucle d’or'), true);
  });

  it('refuse toujours un mot à apostrophe mal écrit ou sans son accent', () => {
    assert.equal(reponseJuste('Carte d’identite', "Carte d'identité"), false);
    assert.equal(reponseJuste('Boucle d’ort', 'Boucle d’or'), false);
    assert.equal(reponseJuste('Boucle dor', 'Boucle d’or'), false);
  });

  it('refuse un mot mal écrit : faute, pluriel, accent oublié', () => {
    assert.equal(reponseJuste('sapain', 'Sapin'), false);
    assert.equal(reponseJuste('sapins', 'Sapin'), false);
    assert.equal(reponseJuste('buche', 'Bûche'), false);
  });

  it('refuse un autre mot et une réponse vide', () => {
    assert.equal(reponseJuste('Guirlande', 'Sapin'), false);
    assert.equal(reponseJuste('', 'Sapin'), false);
    assert.equal(reponseJuste('   ', 'Sapin'), false);
  });
});
