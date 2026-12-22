import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  bilanFin,
  chapeauJugement,
  chapeauQuestion,
  consigneRole,
  exempleDePartie,
  libelleDebat,
  libelleRole,
  libelleSuiteRole,
  messageConfiguration,
  questionsRestantes,
  reglesDuJeu,
  texteDepouillement,
  texteRole,
  titreFin,
  titreJugement,
  titreQuestion,
} from './libelles';

const INS = '\u00a0';
const regles = reglesDuJeu().join('\n');

describe('les règles affichées', () => {
  it('disent les camps, la taupe, la pendule, les jurés, le jugement et la nulle', () => {
    for (const attendu of [
      /deux camps de deux/,
      /un coup sur deux/,
      /l’un des quatre est la taupe/i,
      /jamais les coups à venir/,
      /temps écoulé, partie perdue/i,
      /les deux partenaires/,
      /deux fois par partie/i,
      /2 minutes/,
      /votent en secret/,
      /plus de voix que son partenaire/,
      /à égalité, elle s’en sort/i,
      /seul son partenaire gagne/,
      /personne ne gagne/,
      /on ne peut pas convenir d’une nulle/i,
    ]) {
      assert.match(regles, attendu);
    }
    assert.doesNotMatch(regles, /points|classement/);
  });

  it('racontent une partie en dix lignes au plus', () => {
    const { etapes } = exempleDePartie();
    assert.ok(etapes.length <= 10);
    assert.match(etapes.join('\n'), /Tom gagne seul/);
  });

  it('gardent une espace insécable devant la ponctuation double', () => {
    const textes = [regles, exempleDePartie().intro, ...exempleDePartie().etapes].join('\n');
    assert.doesNotMatch(textes, /[^\u00a0][:;!?»]/);
    assert.doesNotMatch(textes, /'/);
  });
});

describe('les rôles', () => {
  it('tiennent en autant de lettres, taupe ou non : la carte ne change pas de forme', () => {
    assert.equal(texteRole(true), 'Tu es la taupe');
    assert.equal(texteRole(false), 'Tu joues loyal');
    assert.equal(texteRole(true).length, texteRole(false).length);
    const ecart = consigneRole(true).length - consigneRole(false).length;
    assert.ok(Math.abs(ecart) <= 2, `consignes de longueurs voisines, écart de ${ecart}`);
  });

  it('se passent de main en main, jusqu’à la partie', () => {
    assert.equal(libelleSuiteRole(false), 'Joueur suivant');
    assert.equal(libelleSuiteRole(true), 'Tout le monde a lu');
  });
});

describe('les questions des jurés', () => {
  it('annoncent qui a la parole et ce qu’il peut demander', () => {
    assert.equal(titreQuestion(null), `Quel juré interroge${INS}?`);
    assert.equal(titreQuestion('Emma'), 'Emma a la parole');
    assert.match(chapeauQuestion(null), /pendule est arrêtée/);
    assert.match(chapeauQuestion('Emma'), /un coup déjà joué/);
    assert.equal(questionsRestantes(2), '2 questions');
    assert.equal(questionsRestantes(1), '1 question');
    assert.equal(questionsRestantes(0), 'Plus de question');
  });
});

describe('le jugement', () => {
  it('nomme les battus et dit comment ils ont perdu', () => {
    assert.equal(titreJugement(['Léa', 'Tom']), 'Léa et Tom passent en jugement');
    assert.match(chapeauJugement('mat', 'blancs'), /^Les blancs ont perdu\./);
    assert.match(chapeauJugement('temps', 'noirs'), /^Les noirs n’ont plus de temps\./);
  });

  it('compte le débat, puis invite à voter', () => {
    assert.equal(libelleDebat('1:30'), `Débat${INS}: 1:30`);
    assert.equal(libelleDebat(null), 'Le débat est clos, passez au vote');
  });

  it('garde le secret au dépouillement', () => {
    assert.match(texteDepouillement(false), /au milieu de la table/);
    assert.match(texteDepouillement(true), /personne ne gagne/);
  });
});

describe('la fin', () => {
  const fin = {
    partenaire: 'Léa',
    voix: 2,
    votants: 3,
    vainqueursAuxEchecs: ['Bruno', 'Chloé'],
  };

  it('nomme la taupe', () => {
    assert.equal(titreFin('Tom'), 'La taupe était Tom');
  });

  it('dit qui gagne et pourquoi, dans chaque cas', () => {
    assert.equal(
      bilanFin({ ...fin, sort: 'demasquee' }),
      `Démasquée, avec 2 voix sur 3${INS}: tous les autres gagnent.`,
    );
    assert.equal(
      bilanFin({ ...fin, sort: 'echappee', voix: 1 }),
      `Pas démasquée, avec 1 voix sur 3${INS}: elle gagne, et personne d’autre. La victoire de Bruno et Chloé était truquée.`,
    );
    assert.equal(
      bilanFin({ ...fin, sort: 'ratee' }),
      `Son camp a gagné la partie${INS}: le sabotage a échoué. La victoire revient à Léa, malgré la taupe.`,
    );
    assert.equal(bilanFin({ ...fin, sort: 'nulle' }), `Partie nulle${INS}: personne ne gagne.`);
  });

  it('nomme les rôles sans genrer personne', () => {
    assert.deepEqual((['taupe', 'blancs', 'noirs', 'jure'] as const).map(libelleRole), [
      'La taupe',
      'Blancs',
      'Noirs',
      'Au jury',
    ]);
  });
});

describe('les messages de configuration', () => {
  it('disent quoi changer', () => {
    assert.match(messageConfiguration('PAS_ASSEZ_DE_JOUEURS'), /4 joueurs/);
    assert.match(messageConfiguration('TROP_DE_JOUEURS'), /8 joueurs au plus/);
    for (const code of ['PRENOM_VIDE', 'MEME_JOUEUR', 'TEMPS_INVALIDE'] as const) {
      assert.notEqual(messageConfiguration(code), '');
    }
  });
});
