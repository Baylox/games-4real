import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { CONTRATS } from '../domaine/contrats';
import {
  consigneDuContrat,
  contratEnBref,
  exempleDeManche,
  formaterPlis,
  libelleAnnonce,
  libelleBilan,
  libelleVerdict,
  lignesDePoints,
  messageConfiguration,
  messageJoueursManquants,
  nomDuContrat,
  plisEtAnnonce,
  reglesDuJeu,
  texteDeLAnnonce,
  texteDuBilan,
  texteDuVerdict,
} from './libelles';

const lignesDesRegles = (): readonly string[] => textesDesRegles(reglesDuJeu());
const texteDesRegles = (): string => lignesDesRegles().join(' ');

/** Une phrase longue se perd en route : la lecture reste facile sous vingt mots. */
function phrasesTropLongues(textes: readonly string[]): string[] {
  return textes
    .flatMap((texte) => texte.split(/(?<=[.?!])\s+/))
    .filter((phrase) => phrase.split(/\s+/).filter((mot) => /\p{L}/u.test(mot)).length > 20);
}

describe('les contrats à l’écran', () => {
  it('ont chacun un nom court, tous différents', () => {
    const noms = CONTRATS.map(nomDuContrat);
    assert.equal(new Set(noms).size, 6);
    for (const nom of noms) {
      assert.ok(nom.length <= 12, nom);
    }
  });

  it('nomment le voisin en secret, et disent « ton voisin » dans la liste de tous', () => {
    assert.equal(consigneDuContrat('suiveur'), 'Ramasse moins de plis que ton voisin.');
    assert.equal(consigneDuContrat('suiveur', 'Paul'), 'Ramasse moins de plis que Paul.');
  });

  it('se résument en quelques mots pour parler d’un autre', () => {
    const brefs = CONTRATS.map((contrat) => contratEnBref(contrat, 'Paul'));
    assert.deepEqual(brefs, [
      '0 ou 1 pli',
      '2 plis, pas plus',
      'Personne n’a plus de plis',
      'Le dernier pli',
      'Moins de plis que Paul',
      'Au moins un pli, autant qu’un autre',
    ]);
  });

  it('rappellent que le jumeau doit avoir au moins un pli, comme le verdict', () => {
    assert.match(contratEnBref('jumeau', 'Paul'), /au moins un pli/i);
  });

  it('chaque consigne est une phrase courte', () => {
    assert.deepEqual(phrasesTropLongues(CONTRATS.map((contrat) => consigneDuContrat(contrat))), []);
  });
});

describe('les règles affichées', () => {
  it('disent l’essentiel', () => {
    const regles = texteDesRegles();
    for (const attendu of [
      'De 3 à 5 joueurs',
      '32 ou de 52 cartes',
      '6 cartes chacun',
      'contrat secret',
      'à voix haute',
      'pas d’atout',
      'chacun pose une carte, et la plus forte ramasse tout',
      'touche son prénom',
      'un seul joueur',
      'seul en tête',
      'juste après toi',
      'peuvent avoir le même contrat',
      '2\u00a0points, ou 3 si ton annonce était vraie',
      'Touchez le contrat que chacun annonce',
      '7 points',
      '10 points',
    ]) {
      assert.ok(regles.includes(attendu), attendu);
    }
  });

  it('tiennent en phrases courtes, comme l’exemple', () => {
    const { intro, etapes } = exempleDeManche();
    assert.deepEqual(fautesDeLectureFacile(reglesDuJeu()), []);
    assert.deepEqual(phrasesTropLongues([...lignesDesRegles(), intro, ...etapes]), []);
  });

  it('gardent la typographie française', () => {
    const { intro, etapes } = exempleDeManche();
    for (const texte of [...lignesDesRegles(), intro, ...etapes]) {
      assert.doesNotMatch(texte, / [:;?!»]|« |'/, texte);
    }
  });

  it('disent que ces points restent dans la partie', () => {
    assert.match(texteDesRegles(), /ne comptent pas pour la soirée/);
  });
});

describe('les verdicts', () => {
  it('parlent du contrat, pas du joueur : rien ne s’accorde au prénom', () => {
    assert.equal(libelleVerdict('reussi'), 'Contrat réussi');
    assert.equal(libelleVerdict('rate'), 'Contrat raté');
    assert.equal(libelleVerdict('decouvert'), 'Contrat découvert');
  });

  it('disent pourquoi', () => {
    assert.equal(texteDuVerdict('reussi', []), 'Il est rempli, et personne ne l’a deviné.');
    assert.equal(texteDuVerdict('rate', []), 'Il n’est pas rempli.');
    assert.equal(texteDuVerdict('decouvert', ['Alice']), 'Il est rempli, mais Alice l’a deviné.');
    assert.equal(
      texteDuVerdict('decouvert', ['Alice', 'Bruno']),
      'Il est rempli, mais Alice et Bruno l’ont deviné.',
    );
  });
});

describe('les annonces à l’écran', () => {
  it('se rappellent en deux mots, seules ou avec les plis', () => {
    assert.equal(libelleAnnonce('jumeau'), 'Annonce\u00a0: Le jumeau');
    assert.equal(plisEtAnnonce(2, 'jumeau'), '2 plis. Annonce\u00a0: Le jumeau');
    assert.equal(plisEtAnnonce(1, null), '1 pli');
  });

  it('se comparent au contrat dévoilé', () => {
    assert.equal(texteDeLAnnonce('paire', 'paire'), 'Annonce\u00a0: La paire. C’était vrai.');
    assert.equal(texteDeLAnnonce('jumeau', 'paire'), 'Annonce\u00a0: Le jumeau. C’était faux.');
  });
});

describe('le compte', () => {
  it('s’accorde', () => {
    assert.deepEqual([0, 1, 2].map(formaterPlis), ['0 pli', '1 pli', '2 plis']);
    assert.equal(libelleBilan(5, 3), '5 points, dont 3 cette manche');
    assert.equal(libelleBilan(3, 3), '3 points');
    assert.equal(libelleBilan(1, 0), '1 point, rien cette manche');
    assert.equal(libelleBilan(0, 0), '0 point');
  });

  it('le bilan dit ce qui manque pour gagner, ou que c’est fini', () => {
    assert.equal(texteDuBilan([4, 1, 2], 7), 'Le premier à 7 points gagne la partie.');
    assert.equal(
      texteDuBilan([8, 8, 0], 7),
      'Égalité en tête. Le premier seul devant gagne la partie.',
    );
    assert.equal(texteDuBilan([8, 6, 0], 7), 'La partie est jouée.');
  });

  it('la révélation dit qui marque, et pourquoi', () => {
    assert.deepEqual(lignesDePoints('Alice', { contrat: 2, leurre: 1, accusation: 1 }, []), [
      'Alice a réussi son contrat\u00a0: 2\u00a0points.',
      'Alice a trompé la table\u00a0: 1\u00a0point.',
    ]);
    assert.deepEqual(lignesDePoints('Chloé', { contrat: 3, leurre: 0, accusation: 0 }, []), [
      'Chloé a réussi son contrat, et son annonce était vraie\u00a0: 3\u00a0points.',
    ]);
    assert.deepEqual(
      lignesDePoints('David', { contrat: 0, leurre: 0, accusation: 0 }, ['Alice', 'Bruno']),
      ['Alice a deviné\u00a0: 1\u00a0point.', 'Bruno a deviné\u00a0: 1\u00a0point.'],
    );
    assert.deepEqual(lignesDePoints('Emma', { contrat: 0, leurre: 0, accusation: 1 }, []), [
      'Aucun point pour ce contrat.',
    ]);
  });
});

describe('la configuration', () => {
  it('dit ce qui bloque', () => {
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 3 joueurs pour jouer aux Filous. Ajoute ceux qui manquent.',
    );
    assert.equal(
      messageConfiguration('TROP_DE_JOUEURS'),
      'Les filous se jouent à 5 joueurs au plus. Mets quelqu’un en pause, ou passez aux Faussaires.',
    );
  });
});
