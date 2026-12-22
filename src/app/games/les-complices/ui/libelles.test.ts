import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import {
  aideDeLaCarte,
  chapeauFin,
  consigneLecture,
  descriptionVibrations,
  exempleDePartie,
  introDeLAlibi,
  libelleApresLecture,
  libelleApresQuestion,
  libelleApresVote,
  libelleQuestion,
  messageConfiguration,
  reglesDuJeu,
  texteDesSoupcons,
  texteDuCamp,
  titreFin,
} from './libelles';

const phrases = (texte: string): string[] =>
  texte.split(/(?<=[.!?])\s+(?=[\p{Lu}«])/u).filter((phrase) => phrase !== '');

describe('la lecture facile', () => {
  const textes = [
    ...textesDesRegles(reglesDuJeu()),
    exempleDePartie().intro,
    ...exempleDePartie().etapes,
  ];

  it('garde des phrases courtes dans les règles et l’exemple', () => {
    for (const phrase of textes.flatMap(phrases)) {
      assert.ok(phrase.split(/\s+/).length <= 18, phrase);
    }
  });

  it('n’écrit aucun mot en capitales', () => {
    for (const texte of textes) {
      assert.doesNotMatch(texte, /\p{Lu}{2,}/u, texte);
    }
  });

  it('ponctue à la française', () => {
    for (const texte of textes) {
      assert.doesNotMatch(texte, /'| [:;?!»]|« /, texte);
    }
  });
});

describe('les règles des Complices', () => {
  const regles = textesDesRegles(reglesDuJeu()).join(' ').replaceAll('\u00a0', ' ');

  it('disent tout ce qu’il faut pour jouer et gagner', () => {
    for (const passage of [
      '4 à 10',
      'le même alibi',
      'ne savent pas qui est l’autre',
      'trois choses',
      'un seul mot',
      'le droit de mentir',
      'deux prénoms',
      'son prénom et celui de l’autre',
      'Plus de complices que d’innocents',
      'même à égalité',
      'aucun point',
    ]) {
      assert.ok(regles.includes(passage), passage);
    }
  });
});

describe('la première règle', () => {
  it('dit tout de suite ce qui change par rapport à L’intrus', () => {
    assert.match(reglesDuJeu().but, /Deux complices se cherchent/u);
    assert.match(
      textesDesRegles(reglesDuJeu()).join(' '),
      /Dans L’intrus, la table cherche un seul joueur/u,
    );
  });

  it('se lisent facilement', () => {
    assert.deepEqual(fautesDeLectureFacile(reglesDuJeu()), []);
  });
});

describe('la carte', () => {
  it('tient en quelques mots, autant pour un complice que pour un innocent', () => {
    assert.equal(texteDuCamp(true), 'Complice');
    assert.equal(texteDuCamp(false), 'Innocent');
    assert.equal(introDeLAlibi(true), 'Vous étiez');
    assert.equal(introDeLAlibi(false), 'Tu étais');
    assert.equal(aideDeLaCarte(true), 'Trouve l’autre complice.');
    assert.equal(aideDeLaCarte(false), 'Tu as le droit de mentir.');
  });

  it('se lit selon le mode choisi sur le téléphone', () => {
    assert.equal(consigneLecture('maintenir', false), 'Maintiens ici pour lire ta carte');
    assert.equal(consigneLecture('maintenir', true), 'Relâche pour cacher ta carte');
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour lire ta carte');
    assert.equal(consigneLecture('toucher', true), 'Touche encore pour cacher ta carte');
  });
});

describe('les boutons', () => {
  it('annoncent la suite sans rien trahir', () => {
    assert.equal(libelleApresLecture(false), 'Joueur suivant');
    assert.equal(libelleApresLecture(true), 'Premier mot');
    assert.equal(libelleQuestion(2, 3), 'Mot 2 sur 3');
    assert.equal(libelleApresQuestion(2, 3), 'Mot suivant');
    assert.equal(libelleApresQuestion(3, 3), 'Ouvrir le débat');
    assert.equal(libelleApresQuestion(2, 2), 'Ouvrir le débat');
    assert.equal(libelleApresVote(false), 'Joueur suivant');
    assert.equal(libelleApresVote(true), 'Finir le vote');
  });
});

describe('la fin', () => {
  it('nomme le camp vainqueur', () => {
    assert.equal(titreFin('complices'), 'Les complices gagnent');
    assert.equal(titreFin('innocents'), 'Les innocents gagnent');
  });

  it('dit pourquoi : combien ont trouvé dans chaque camp', () => {
    for (const [trouveurs, temoins, attendu] of [
      [2, 0, 'Les deux complices se sont trouvés. Aucun innocent ne les a démasqués.'],
      [2, 1, 'Les deux complices se sont trouvés. Un seul innocent les a démasqués.'],
      [
        2,
        2,
        'Les deux complices se sont trouvés. 2 innocents les ont démasqués. À égalité, les innocents gagnent.',
      ],
      [2, 3, 'Les deux complices se sont trouvés. 3 innocents les ont démasqués.'],
      [1, 0, 'Un seul complice a trouvé l’autre. Aucun innocent ne les a démasqués.'],
      [
        1,
        1,
        'Un seul complice a trouvé l’autre. Un seul innocent les a démasqués. À égalité, les innocents gagnent.',
      ],
      [0, 0, 'Aucun complice n’a trouvé l’autre.'],
      [0, 1, 'Aucun complice n’a trouvé l’autre. Un seul innocent les a démasqués.'],
    ] as const) {
      assert.equal(chapeauFin(trouveurs, temoins), attendu);
    }
  });

  it('compte ceux qui ont cru au bluff', () => {
    assert.equal(texteDesSoupcons(1), 'Un innocent y a cru.');
    assert.equal(texteDesSoupcons(3), '3 innocents y ont cru.');
  });
});

describe('les messages de configuration', () => {
  it('disent combien il faut être', () => {
    assert.equal(
      messageConfiguration('PAS_ASSEZ_DE_JOUEURS'),
      'Il faut au moins 4 joueurs pour jouer aux Complices.',
    );
    assert.equal(
      messageConfiguration('TROP_DE_JOUEURS'),
      'Les complices se jouent à 10 joueurs au plus.',
    );
  });
});

describe('les vibrations', () => {
  it('ne promettent une vibration qu’à la première lecture d’une carte', () => {
    assert.equal(
      descriptionVibrations(),
      'Le téléphone vibre la première fois qu’une carte s’ouvre, jamais quand on la relit.',
    );
  });
});
