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
  pointsDesDevins,
  pointsDuJoueur,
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
    assert.equal(
      consigneDuContrat('suiveur'),
      'Ramasse moins de plis que ton voisin. À égalité, c’est raté.',
    );
    assert.equal(
      consigneDuContrat('suiveur', 'Paul'),
      'Ramasse moins de plis que Paul. À égalité, c’est raté.',
    );
  });

  it('se résument en quelques mots pour parler d’un autre', () => {
    const brefs = CONTRATS.map((contrat) => contratEnBref(contrat, 'Paul'));
    assert.deepEqual(brefs, [
      '0 ou 1 pli',
      'Exactement 2 plis',
      'Le plus de plis, même à égalité',
      'Le dernier pli',
      'Moins de plis que Paul',
      'Autant qu’un autre, zéro exclu',
    ]);
  });

  it('tranchent les cas mal compris : zéro pli pour le jumeau, l’égalité pour le gourmand', () => {
    assert.equal(
      consigneDuContrat('jumeau'),
      'Ramasse autant de plis qu’un autre joueur. Avec 0 pli, c’est raté.',
    );
    assert.equal(
      consigneDuContrat('gourmand'),
      'Ramasse le plus de plis. À égalité en tête, c’est réussi.',
    );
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
      '6 cartes à chacun',
      'Chaque tour s’appelle un pli',
      'contrat secret',
      'à voix haute',
      'pas d’atout',
      'Le premier pose une carte, et les autres suivent sa couleur s’ils le peuvent',
      'La plus forte carte de cette couleur ramasse le pli\u00a0: l’as, puis le roi.',
      'touche son prénom et commence le pli suivant',
      'puis valet, dame, roi et as',
      'l’as de pique. Elle ne peut pas gagner',
      'Le premier joueur est tiré au sort',
      'Il reste le même toute la partie',
      'Après le dernier de la liste, on revient au premier',
      'Tu ne peux pas t’accuser toi-même',
      'même si ce contrat est raté',
      'un seul joueur',
      'seul en tête',
      'peuvent avoir le même contrat',
      'Contrat rempli\u00a0: 1\u00a0point, et 1 de plus si personne ne l’a deviné.',
      'Contrat rempli et annonce vraie\u00a0: encore 1\u00a0point.',
      'Contrat raté\u00a0: aucun de ces points.',
      'Si c’est juste, l’accusateur marque 1\u00a0point.',
      'Si c’est faux, l’accusé marque 1\u00a0point.',
      '7 points',
      '10 points',
    ]) {
      assert.ok(regles.includes(attendu), attendu);
    }
  });

  it('expliquent les six contrats un par un, avec les mots de l’écran', () => {
    const section = reglesDuJeu().details.find(({ repere }) => repere === 'contrats');
    assert.deepEqual(
      section?.lignes.map((ligne) => (typeof ligne === 'string' ? ligne : ligne.nom)),
      CONTRATS.map(nomDuContrat),
    );
    section?.lignes.forEach((ligne, rang) => {
      const texte = typeof ligne === 'string' ? ligne : ligne.texte;
      assert.ok(texte.startsWith(consigneDuContrat(CONTRATS[rang])), texte);
    });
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

  it('la révélation donne chaque point sur sa ligne, avec sa raison', () => {
    const tout = { rempli: 1, secret: 1, annonce: 1, leurre: 1, accusation: 1 } as const;
    assert.deepEqual(pointsDuJoueur('Alice', tout), [
      'Contrat rempli\u00a0: 1\u00a0point.',
      'Personne ne l’a deviné\u00a0: 1\u00a0point.',
      'Annonce vraie\u00a0: 1\u00a0point.',
      'On accuse Alice à tort\u00a0: 1\u00a0point.',
    ]);
    const rien = { rempli: 0, secret: 0, annonce: 0, leurre: 0, accusation: 1 } as const;
    assert.deepEqual(pointsDuJoueur('Emma', rien), ['Aucun point.']);
    assert.deepEqual(pointsDesDevins(['Alice', 'Bruno']), [
      'Alice a deviné\u00a0: 1\u00a0point.',
      'Bruno a deviné\u00a0: 1\u00a0point.',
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
