import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ecrireRegles } from '../ui/regles/regles';
import { fautesDeLectureFacile } from '../ui/regles/aides-test';
import {
  annonceDuFlair,
  defiDuFlair,
  libelleChoix,
  libelleDame,
  libelleFin,
  libelleQuestion,
  libelleJustes,
  libelleVerdict,
  reglesDuPari,
} from './libelles-paris';

const net = (texte: string): string => texte.replace(/\u00a0/g, ' ');

describe('les mots du pari de la table', () => {
  it('nomme le meilleur flair, ex æquo compris', () => {
    assert.equal(net(annonceDuFlair(['Tom'])), 'Meilleur flair : Tom');
    assert.equal(net(annonceDuFlair(['Tom', 'Emma'])), 'Meilleur flair : Tom et Emma, ex æquo');
    assert.equal(net(annonceDuFlair([])), 'Personne n’a vu juste');
  });

  it('propose le défi au meilleur flair', () => {
    const duel = ['Léa', 'Bruno'];
    assert.equal(net(defiDuFlair(['Tom'], 'Léa', duel) ?? ''), 'Tom peut défier Léa.');
    assert.equal(
      net(defiDuFlair(['Tom', 'Emma'], 'Léa', duel) ?? ''),
      'Tom et Emma, décidez qui défie Léa.',
    );
    assert.equal(net(defiDuFlair(['Tom'], null, duel) ?? ''), 'Tom peut défier Léa ou Bruno.');
    assert.equal(defiDuFlair([], 'Léa', duel), null);
  });

  it('nomme les deux joueurs avec leur couleur, puis « Personne »', () => {
    const duel = ['Léa', 'Bruno'];
    assert.equal(net(libelleDame(0, duel)), 'Léa (blancs)');
    assert.equal(net(libelleDame(1, duel)), 'Bruno (noirs)');
    assert.equal(libelleDame('personne', duel), 'Personne');
    assert.equal(libelleDame('inconnue', duel), 'On ne sait plus');
  });

  it('dit le verdict de chaque pari, « Ne compte pas » quand la table ne sait plus', () => {
    assert.equal(libelleVerdict('juste'), 'Juste');
    assert.equal(libelleVerdict('rate'), 'Raté');
    assert.equal(libelleVerdict('annule'), 'Ne compte pas');
  });

  it('accorde le nombre de paris justes', () => {
    assert.equal(net(libelleJustes(0)), '0 pari juste');
    assert.equal(net(libelleJustes(1)), '1 pari juste');
    assert.equal(net(libelleJustes(2)), '2 paris justes');
    assert.equal(net(libelleJustes(3)), '3 paris justes');
  });

  it('nomme chaque fin pariable', () => {
    assert.equal(libelleFin('paire'), 'Paire prise');
    assert.equal(libelleFin('mat'), 'Mat ou abandon');
    assert.equal(libelleFin('temps'), 'Au temps');
    assert.equal(libelleFin('nulle'), 'Nulle');
  });

  it('pose chaque question du pari', () => {
    assert.equal(libelleQuestion('vainqueur'), 'Qui gagne\u00a0?');
    assert.equal(libelleQuestion('dame'), 'Qui perd sa dame en premier\u00a0?');
    assert.equal(libelleQuestion('fin'), 'Comment ça finit\u00a0?');
  });

  it('écrit le choix de chaque pari comme on le dit à voix haute', () => {
    assert.equal(
      libelleChoix({ question: 'dame', choix: 'personne', verdict: 'juste' }),
      'Personne',
    );
    assert.equal(libelleChoix({ question: 'dame', choix: 'Bruno', verdict: 'rate' }), 'Bruno');
    assert.equal(
      libelleChoix({ question: 'fin', choix: 'mat', verdict: 'juste' }),
      'Mat ou abandon',
    );
    assert.equal(libelleChoix({ question: 'fin', choix: 'paire', verdict: 'rate' }), 'Paire prise');
    assert.equal(libelleChoix({ question: 'vainqueur', choix: 'Léa', verdict: 'juste' }), 'Léa');
  });
});

describe('les règles du pari de la table, avec l’option « Armageddon »', () => {
  const NULLE_RATEE =
    'Nulle sans vainqueur : le pari sur le vainqueur est raté pour tous. Les autres comptent.';
  const armageddon = reglesDuPari(true, { armageddon: true });
  const texte = armageddon.lignes.join('\n');

  it('disent qu’une nulle fait gagner les noirs, pour le pari aussi', () => {
    assert.equal(texte.includes(NULLE_RATEE), false);
    assert.ok(texte.includes('sauf avec l’option « Armageddon »'));
    assert.ok(texte.includes('une nulle fait gagner les noirs, pour le pari aussi'));
  });

  it('se lisent facilement', () => {
    const regles = ecrireRegles({ but: 'Gagne.', etapes: ['Joue.'], details: [armageddon] });
    assert.deepEqual(fautesDeLectureFacile(regles), []);
  });

  it('ne changent rien pour les jeux sans « Armageddon »', () => {
    for (const avecLaFin of [true, false]) {
      const lignes = reglesDuPari(avecLaFin).lignes;
      assert.ok(lignes.includes(NULLE_RATEE));
      assert.equal(lignes.join('\n').includes('Armageddon'), false);
    }
  });
});

describe('les règles du pari de la table', () => {
  for (const avecLaFin of [true, false]) {
    const section = reglesDuPari(avecLaFin);
    const texte = section.lignes.join('\n');

    it(`se lisent facilement (${avecLaFin ? 'trois paris' : 'deux paris'})`, () => {
      const regles = ecrireRegles({ but: 'Gagne.', etapes: ['Joue.'], details: [section] });
      assert.deepEqual(fautesDeLectureFacile(regles), []);
    });

    it(`disent l’essentiel (${avecLaFin ? 'trois paris' : 'deux paris'})`, () => {
      assert.equal(section.titre, 'Le pari de la table');
      for (const morceau of [
        'À trois ou plus',
        'avant le premier coup',
        'en secret',
        'Jamais souffler un coup',
        'perd sa dame en premier',
        'sacrifiée ou échangée compte',
        'pion promu ne compte pas',
        'Nulle',
        'peut défier le vainqueur',
        'le plus de paris justes',
        'choisissent entre eux',
        'rien d’autre à gagner',
      ]) {
        assert.ok(texte.includes(morceau), morceau);
      }
      assert.equal(texte.includes('comment la partie finit'), avecLaFin);
    });
  }
});
