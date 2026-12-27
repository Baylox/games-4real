import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { verdict } from '../domaine/verdict';
import { ALIBIS } from '../session/donnees';
import {
  aideAlibisFamille,
  aideDeLaCarte,
  descriptionAlibisFamille,
  estUnLieuLong,
  annonceDuVote,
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
  resumeAlibis,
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
      'Après deux mots chacun, discutez.',
      'Vous pouvez dire où vous étiez, en vrai ou en faux. Personne n’est obligé de répondre.',
      'Chacun redit ses deux premiers mots et ajoute le nouveau',
      'Craquement, souffler, cousin',
      'touche son prénom et celui de l’autre',
      'Si plus de complices que d’innocents ont trouvé, les complices gagnent',
      'même à égalité, les innocents gagnent',
      'Il faut les deux bons',
      'Un innocent ne touche jamais son propre prénom',
      'Tu peux redire le mot d’un autre',
      'aucun point',
    ]) {
      assert.ok(regles.includes(passage), passage);
    }
  });

  it('disent où ajouter ses propres alibis, sans changer la règle', () => {
    assert.ok(regles.includes('Tu peux ajouter tes propres alibis'), regles);
    assert.ok(regles.includes('dans le volet « Les alibis »'), regles);
  });
});

describe('le volet « Les alibis »', () => {
  it('résume le choix fait', () => {
    assert.equal(resumeAlibis(false), 'Les alibis du jeu');
    assert.equal(resumeAlibis(true), 'Avec les alibis de la famille');
  });

  it('explique l’option et le lien en phrases courtes, à la française', () => {
    assert.equal(
      descriptionAlibisFamille(),
      'Tes alibis rejoignent ceux du jeu. Chaque carte est tirée dans cette liste.',
    );
    assert.equal(
      aideAlibisFamille(),
      'Une maison, une fête, une voiture de la famille\u00a0: écris tes propres alibis.',
    );
    for (const texte of [descriptionAlibisFamille(), aideAlibisFamille()]) {
      assert.doesNotMatch(texte, /'| [:;?!»]|« /, texte);
      for (const phrase of phrases(texte)) {
        assert.ok(phrase.split(/\s+/).length <= 18, phrase);
      }
    }
  });
});

describe('pourquoi un innocent ment', () => {
  it('se dit dès les étapes, avec ce que ça rapporte', () => {
    const etapes = reglesDuJeu().etapes.join(' ').replaceAll('\u00a0', ' ');
    assert.ok(etapes.includes('Tu es innocent : mens pour ressembler à un complice'), etapes);
    assert.ok(etapes.includes('Un complice qui te prend pour l’autre rate son vote'), etapes);
    const tout = textesDesRegles(reglesDuJeu()).join(' ').replaceAll('\u00a0', ' ');
    assert.ok(tout.includes('Si aucun complice ne trouve l’autre, les innocents gagnent'), tout);
  });
});

describe('la partie en exemple', () => {
  const etapes = exempleDePartie().etapes.join(' ').replaceAll('\u00a0', ' ');
  const [alice, bruno, chloe, david, emma] = [0, 1, 2, 3, 4];

  it('suit les vraies règles : les votes racontés donnent bien ce vainqueur', () => {
    assert.ok(etapes.includes('Emma touche Emma et Bruno'), etapes);
    assert.ok(etapes.includes('Bruno touche Bruno et Chloé'), etapes);
    assert.ok(etapes.includes('David touche Bruno et Emma'), etapes);
    const issue = verdict(
      [bruno, emma],
      [
        [bruno, chloe],
        [bruno, chloe],
        [alice, bruno],
        [bruno, emma],
        [bruno, emma],
      ],
    );
    assert.deepEqual(issue, { vainqueur: 'innocents', trouveurs: [emma], temoins: [david] });
    assert.ok(etapes.includes('C’est l’égalité : les innocents gagnent'), etapes);
  });

  it('montre ce que le mensonge a changé', () => {
    const sansMensonge = verdict(
      [bruno, emma],
      [
        [bruno, chloe],
        [bruno, emma],
        [alice, bruno],
        [bruno, emma],
        [bruno, emma],
      ],
    );
    assert.equal(sansMensonge.vainqueur, 'complices');
    assert.ok(etapes.includes('Deux complices contre un innocent : les complices gagnaient'));
  });
});

describe('la première règle', () => {
  it('dit tout de suite ce qui change par rapport à L’intrus', () => {
    assert.match(
      reglesDuJeu().but,
      /Les deux complices doivent se trouver, et les innocents doivent les démasquer ou les tromper/u,
    );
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

  it('annonce chaque toucher du vote aux lecteurs d’écran, sans accord de genre', () => {
    assert.equal(annonceDuVote({ choisi: 'Léa', nombre: 1 }), 'Tu choisis Léa. 1 choix sur 2.');
    assert.equal(
      annonceDuVote({ choisi: 'Marc', retire: 'Paul', nombre: 2 }),
      'Tu enlèves Paul et tu choisis Marc. 2 choix sur 2.',
    );
    assert.equal(annonceDuVote({ retire: 'Léa', nombre: 1 }), 'Tu enlèves Léa. 1 choix sur 2.');
    assert.equal(annonceDuVote({ retire: 'Léa', nombre: 0 }), 'Tu enlèves Léa. 0 choix sur 2.');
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

describe('un lieu long sur la carte', () => {
  it('ne concerne aucun alibi du jeu, seulement un long alibi de la famille', () => {
    assert.ok(ALIBIS.every((alibi) => !estUnLieuLong(alibi)));
    assert.equal(estUnLieuLong('a'.repeat(30)), false);
    assert.equal(estUnLieuLong('a'.repeat(31)), true);
    assert.equal(estUnLieuLong('dans la vieille 4L de tonton Jean-Pierre'), true);
  });
});
