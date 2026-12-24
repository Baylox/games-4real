import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import {
  aideDeLaCarte,
  consigneDuDebat,
  consigneDuMot,
  consigneLecture,
  descriptionVibrations,
  exempleDePartie,
  introDeLAlibi,
  libelleApresDebat,
  libelleApresLecture,
  libelleApresQuestion,
  libelleApresVote,
  libelleDebat,
  libelleQuestion,
  messageConfiguration,
  reglesDuJeu,
  texteDuCamp,
  verdictEnChiffres,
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
      'un seul mot',
      'le droit de mentir',
      'Après deux mots, discutez.',
      'Vous pouvez dire où vous étiez, en vrai ou en faux. Personne n’est obligé de répondre.',
      'Chacun redit ses deux premiers mots, puis ajoute le nouveau',
      'Craquement, souffler, cousin',
      'touche son prénom et celui de l’autre',
      'plus nombreux que les innocents',
      'À égalité, les innocents gagnent',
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
  });

  it('donne à chaque camp sa mission et un conseil, texte aussi long pour l’un que pour l’autre', () => {
    const complice = aideDeLaCarte(true);
    const innocent = aideDeLaCarte(false);
    assert.equal(
      innocent.replaceAll('\u00a0', ' '),
      'Trouve les deux complices. Conseil : fais semblant d’en être un, ils se tromperont.',
    );
    assert.equal(
      complice.replaceAll('\u00a0', ' '),
      'Trouve l’autre complice. Conseil : méfie-toi des innocents, ils te piègent.',
    );
    assert.ok(Math.abs(complice.length - innocent.length) <= 8);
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
    assert.equal(libelleApresQuestion(1, 3), 'Mot suivant');
    assert.equal(libelleApresQuestion(2, 3), 'Ouvrir la discussion');
    assert.equal(libelleApresQuestion(3, 3), 'Dernière discussion');
    assert.equal(libelleApresQuestion(1, 2), 'Mot suivant');
    assert.equal(libelleApresQuestion(2, 2), 'Dernière discussion');
    assert.equal(libelleDebat(true), 'Première discussion');
    assert.equal(libelleDebat(false), 'Dernière discussion');
    assert.equal(libelleApresDebat(true), 'Dernier mot');
    assert.equal(libelleApresDebat(false), 'Passer au vote');
    assert.equal(libelleApresVote(false), 'Joueur suivant');
    assert.equal(libelleApresVote(true), 'Finir le vote');
  });
});

describe('la fin', () => {
  it('compte, puis conclut', () => {
    for (const [trouveurs, temoins, attendu] of [
      [1, 1, 'Un partout : les innocents gagnent.'],
      [2, 2, 'Deux partout : les innocents gagnent.'],
      [0, 0, 'Zéro partout : les innocents gagnent.'],
      [2, 1, 'Deux contre un : les complices gagnent.'],
      [1, 0, 'Un contre zéro : les complices gagnent.'],
      [0, 8, 'Huit contre zéro : les innocents gagnent.'],
    ] as const) {
      assert.equal(verdictEnChiffres(trouveurs, temoins).replaceAll('\u00a0', ' '), attendu);
    }
  });
});

describe('les consignes de la table', () => {
  it('demandent un mot, puis de redire les deux premiers avec le dernier', () => {
    assert.equal(consigneDuMot(1), 'Pense à ton alibi. Chacun dit un seul mot. Mentir est permis.');
    assert.equal(consigneDuMot(2), consigneDuMot(1));
    assert.equal(consigneDuMot(3), 'Chacun redit ses deux premiers mots, puis ajoute le nouveau.');
  });

  it('disent ce qu’on a le droit de dire, puis renvoient aux premiers mots', () => {
    assert.equal(
      consigneDuDebat(true),
      'Vous pouvez dire où vous étiez, en vrai ou en faux. Personne n’est obligé de répondre.',
    );
    assert.equal(
      consigneDuDebat(false),
      'Faites court. Repensez aux premiers mots de chacun, puis votez en secret.',
    );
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
