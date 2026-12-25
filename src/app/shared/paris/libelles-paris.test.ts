import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ecrireRegles } from '../ui/regles/regles';
import { fautesDeLectureFacile } from '../ui/regles/aides-test';
import {
  annonceDuFlair,
  defiDuFlair,
  libelleDame,
  libelleJustes,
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

  it('accorde le nombre de paris justes', () => {
    assert.equal(net(libelleJustes(0)), '0 pari juste');
    assert.equal(net(libelleJustes(2)), '2 paris justes');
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
