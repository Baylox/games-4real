import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { sontDuMemeCamp } from '../domaine/tirage';
import { verdict } from '../domaine/verdict';
import { BRUNO, CHLOE, DAVID, finir } from '../session/aides-test';
import {
  accusationAttendue,
  aideDeLaCarte,
  aideDuRecit,
  annonceDeLaNuit,
  chapeauFin,
  consigneLecture,
  exempleDePartie,
  libelleApresLAppel,
  libelleApresLecture,
  libelleDuCamp,
  libelleNumeroDAppel,
  messageConfiguration,
  questionsApresLAppel,
  reglesDuJeu,
  signalDeLAccusation,
  texteDuCompte,
  titreFin,
  verdictDuRecit,
} from './libelles';

const simple = (texte: string): string => texte.replaceAll('\u00a0', ' ');
const phrases = (texte: string): string[] =>
  texte.split(/(?<=[.!?])\s+(?=[\p{Lu}«])/u).filter((phrase) => phrase !== '');

describe('les règles de Ne quittez pas', () => {
  const regles = reglesDuJeu();
  const tout = simple(textesDesRegles(regles).join(' '));

  it('se lisent facilement, en six étapes', () => {
    assert.deepEqual(fautesDeLectureFacile(regles), []);
    assert.equal(regles.etapes.length, 6);
  });

  it('donnent d’abord le but des deux camps', () => {
    const but = simple(regles.but);
    assert.match(but, /^Des voleurs se cachent parmi vous/);
    assert.match(but, /les honnêtes doivent les trouver/);
    assert.match(but, /les voleurs doivent faire accuser un honnête/);
  });

  it('racontent la partie dans l’ordre : les camps, qui appelle, le risque, l’indice, la fin', () => {
    const reperes = [
      'honnête ou voleur',
      'c’est un témoin, joué par l’écran',
      'un indice vrai à la personne qui décroche',
      'si un voleur décroche, il vole aussi un tableau',
      'Personne ne décroche deux fois',
      'aux questions du témoin',
      'du même camp, ou de camps opposés',
      'Un voleur a le droit de mentir',
      'Accusez autant de personnes que de tableaux',
      'les honnêtes gagnent',
      'Un honnête parmi elles : les voleurs gagnent',
    ];
    const essentiel = simple(regles.etapes.join(' '));
    const places = reperes.map((repere) => essentiel.indexOf(repere));
    for (const [rang, place] of places.entries()) {
      assert.ok(place > (places[rang - 1] ?? -1), reperes[rang]);
    }
  });

  it('disent tout ce qu’il faut pour jouer et gagner', () => {
    for (const passage of [
      '4 à 8 joueurs',
      'Personne n’appelle pour de vrai',
      'sans que personne le voie',
      'Un honnête le répète sans rien changer',
      'c’est le seul moyen de savoir qui est du même camp',
      'Deux voleurs qui décrochent sont plus durs à trouver qu’un seul',
      'À 4, 7 ou 8 joueurs : si aucun voleur ne décroche, les voleurs perdent',
      'À 5 ou 6 joueurs, cela n’arrive jamais',
      'tirée au sort',
      'Elle ne peut pas refuser',
      'En cas d’égalité, la personne qui vient de raccrocher choisit',
      'pose d’abord une question à celle qui vient de raccrocher',
      'Jamais soi-même',
      'dire vrai, changer les camps, changer les prénoms, ou les deux',
      'Aucun tableau volé',
      'Un tableau volé à chaque appel',
      'Une seconde égalité : les voleurs gagnent',
      'À 4 joueurs',
      'dormeur',
      'répondeur',
      'aucun point',
      'ne s’annoncent plus, même par un voleur',
      'Ne montre jamais l’écran',
      'relire sa carte',
      'aux deux camps',
      'À 5 joueurs : deux voleurs, quatre appels',
      'À 6 joueurs : deux voleurs, cinq appels',
      'À 7 ou 8 joueurs : trois voleurs, trois appels',
    ]) {
      assert.ok(tout.includes(passage), passage);
    }
  });

  it('n’emploient que des mots simples : honnête, voleur, indice', () => {
    const { intro, etapes } = exempleDePartie();
    const affiches = [
      tout,
      intro,
      ...etapes,
      ...annonceDeLaNuit(4, 3),
      aideDuRecit(true),
      aideDuRecit(false),
      titreFin('honnetes'),
      titreFin('voleurs'),
      chapeauFin('innocent-accuse', 1),
      chapeauFin('egalite', 1),
    ];
    for (const texte of affiches) {
      assert.doesNotMatch(texte, /tuyau|bande|maison|innocent/i, texte);
    }
  });

  it('ponctuent à la française, sans mot en capitales', () => {
    const { intro, etapes } = exempleDePartie();
    for (const texte of [...textesDesRegles(regles), intro, ...etapes]) {
      assert.doesNotMatch(texte, /'| [:;?!»]|« /, texte);
      assert.doesNotMatch(texte, /\p{Lu}{2,}/u, texte);
    }
  });
});

describe('la partie en exemple', () => {
  const { intro, etapes } = exempleDePartie();
  const tout = simple([intro, ...etapes].join(' '));

  it('tient en dix lignes et en phrases courtes', () => {
    assert.ok(etapes.length <= 10);
    for (const phrase of [intro, ...etapes].flatMap(phrases)) {
      assert.ok(phrase.split(/\s+/).length <= 20, phrase);
    }
  });

  it('dit qui est voleur, et pourquoi on accuse la bonne personne', () => {
    assert.ok(tout.includes('Karim et Sophie sont les voleurs'));
    assert.ok(tout.includes('C’est un voleur : en décrochant, il vole un tableau'));
    assert.ok(tout.includes('Un seul voleur a donc décroché. L’autre est Sophie'));
  });

  it('donne assez d’indices pour ne laisser qu’un coupable', () => {
    const [helene, paul, karim, julie, sophie] = [0, 1, 2, 3, 4];
    const recits = [
      { qui: paul, paire: [helene, sophie], memeCamp: false },
      { qui: karim, paire: [paul, sophie], memeCamp: true },
      { qui: julie, paire: [karim, sophie], memeCamp: true },
      { qui: helene, paire: [paul, karim], memeCamp: false },
    ] as const;
    const coupables = recits
      .map(({ qui }) => qui)
      .filter((coupable) =>
        recits.every(
          ({ qui, paire, memeCamp }) =>
            qui === coupable || sontDuMemeCamp([coupable, sophie], paire) === memeCamp,
        ),
      );
    assert.deepEqual(coupables, [karim]);
  });

  it('suit les vraies règles : indices, vol et vainqueur', () => {
    const [helene, paul, karim, julie, sophie] = [0, 1, 2, 3, 4];
    const voleurs = [karim, sophie];
    assert.ok(tout.includes('Hélène et Sophie, camps opposés'));
    assert.equal(sontDuMemeCamp(voleurs, [helene, sophie]), false);
    assert.ok(tout.includes('Paul et Julie, même camp'));
    assert.equal(sontDuMemeCamp(voleurs, [paul, julie]), true);
    assert.ok(tout.includes('Paul et Sophie, même camp'));
    assert.equal(sontDuMemeCamp(voleurs, [paul, sophie]), false, 'Karim ment');
    assert.ok(tout.includes('Karim et Sophie, même camp'));
    assert.equal(verdict(voleurs, [paul, karim, julie, helene], [karim]).vainqueur, 'honnetes');
    assert.ok(tout.includes('Paul et Karim, camps opposés'));
    assert.equal(sontDuMemeCamp(voleurs, [paul, karim]), false);
    assert.ok(tout.includes('La table accuse Karim'));
    assert.ok(tout.includes('les honnêtes gagnent'));
  });
});

describe('la carte', () => {
  it('tient en quelques mots, autant pour un voleur que pour un honnête', () => {
    assert.equal(libelleDuCamp(true), 'Voleur');
    assert.equal(libelleDuCamp(false), 'Honnête');
    const voleur = aideDeLaCarte(true);
    const honnete = aideDeLaCarte(false);
    assert.equal(
      simple(voleur),
      'Tu as le droit de mentir. Conseil : essaie de décrocher, toi aussi.',
    );
    assert.equal(
      simple(honnete),
      'Dis toujours la vérité. Conseil : méfie-toi de qui veut décrocher.',
    );
    assert.ok(Math.abs(voleur.length - honnete.length) <= 5);
    assert.equal(consigneLecture('maintenir', false), 'Maintiens ici pour lire ta carte');
    assert.equal(consigneLecture('maintenir', true), 'Relâche pour cacher ta carte');
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour lire ta carte');
    assert.equal(consigneLecture('toucher', true), 'Touche encore pour cacher ta carte');
    assert.equal(libelleApresLecture(true), 'Commencer la nuit');
    assert.equal(libelleApresLecture(false), 'Joueur suivant');
  });
});

describe('la nuit', () => {
  it('s’annonce selon la tablée, dormeur compris', () => {
    const cinq = annonceDeLaNuit(5, 4).map(simple);
    assert.ok(cinq.includes('Deux voleurs se cachent parmi vous.'), cinq.join(' '));
    assert.ok(cinq.some((ligne) => ligne.includes('quatre fois')));
    assert.equal(
      cinq.some((ligne) => ligne.includes('dormeur')),
      false,
    );
    assert.ok(
      annonceDeLaNuit(5, 3).some((ligne) => ligne.includes('trois fois')),
      'une partie commencée avec trois appels',
    );
    assert.ok(annonceDeLaNuit(4, 3).some((ligne) => ligne.includes('dormeur')));
    assert.ok(annonceDeLaNuit(7, 3)[0].startsWith('Trois voleurs'));
    for (const nombre of [4, 5, 6, 7, 8]) {
      assert.ok(annonceDeLaNuit(nombre, 5).length <= 6);
      for (const phrase of annonceDeLaNuit(nombre, 5).flatMap(phrases)) {
        assert.ok(phrase.split(/\s+/).length <= 14, phrase);
      }
    }
  });

  it('rappelle le but de chaque camp avant le premier appel, en une phrase chacun', () => {
    for (const nombre of [4, 5, 7]) {
      const lignes = annonceDeLaNuit(nombre, 3).map(simple);
      assert.deepEqual(lignes.slice(1, 3), [
        'Le but des honnêtes : trouver qui a volé.',
        'Le but des voleurs : faire accuser un honnête.',
      ]);
    }
  });

  it('propose des questions qui obligent à se mouiller', () => {
    assert.deepEqual(questionsApresLAppel(1).map(simple), [
      '« Qui ne doit surtout pas décrocher ? »',
      '« Si tu devais accuser maintenant, ce serait qui ? »',
    ]);
    assert.deepEqual(questionsApresLAppel(2).map(simple), [
      '« Qui ne doit surtout pas décrocher ? »',
      '« Si tu devais accuser maintenant, ce serait qui ? »',
      '« Qui a menti avant toi ? »',
    ]);
  });

  it('rappelle qu’on ne se pointe jamais soi-même', () => {
    for (const vols of [1, 2, 3]) {
      assert.ok(signalDeLAccusation(vols).endsWith(' Jamais soi-même.'), signalDeLAccusation(vols));
    }
  });

  it('numérote les appels', () => {
    assert.equal(libelleNumeroDAppel(1, 3), 'Appel 1 sur 3');
    assert.equal(libelleApresLAppel(1, 3), 'Appel suivant');
    assert.equal(libelleApresLAppel(3, 3), 'Qui a gagné\u00a0?');
  });

  it('compte les tableaux à l’aube, et dit combien de personnes accuser', () => {
    assert.equal(texteDuCompte(0), 'Aucun tableau n’a disparu.');
    assert.equal(texteDuCompte(1), 'Un tableau a disparu.');
    assert.equal(texteDuCompte(2), 'Deux tableaux ont disparu.');
    assert.equal(texteDuCompte(3), 'Trois tableaux ont disparu.');
    assert.deepEqual(accusationAttendue(1), {
      debut: 'Accusez une personne\u00a0:',
      liaison: 'ou',
    });
    assert.deepEqual(accusationAttendue(2), {
      debut: 'Accusez deux personnes parmi',
      liaison: 'et',
    });
    assert.ok(signalDeLAccusation(1).includes('chacun pointe une personne.'));
    assert.ok(signalDeLAccusation(2).includes('chacun pointe deux personnes, une par main.'));
  });

  it('aide à raconter, dans une phrase aussi longue et bâtie pareil pour les deux camps', () => {
    const [voleur, honnete] = [aideDuRecit(true), aideDuRecit(false)];
    assert.equal(voleur, 'Tu peux modifier le camp ou les prénoms.');
    assert.equal(honnete, 'Tu dois respecter le camp et les prénoms.');
    assert.ok(Math.abs(voleur.length - honnete.length) <= 1);
    const virgules = (phrase: string): number => phrase.split(',').length;
    assert.equal(virgules(voleur), virgules(honnete));
  });
});

describe('la fin', () => {
  it('donne le vainqueur et la raison', () => {
    assert.equal(titreFin('honnetes'), 'Les honnêtes gagnent');
    assert.equal(titreFin('voleurs'), 'Les voleurs gagnent');
    for (const raison of [
      'aucun-vol',
      'tout-vole',
      'demasques',
      'innocent-accuse',
      'egalite',
    ] as const) {
      assert.match(chapeauFin(raison, 1), /^\p{Lu}.*\.$/u);
    }
    assert.equal(chapeauFin('demasques', 1), 'La table a trouvé le voleur.');
    assert.equal(chapeauFin('demasques', 2), 'La table a trouvé les deux voleurs.');
  });

  it('compare chaque récit au vrai indice', () => {
    const [{ tuyau }] = finir([BRUNO, CHLOE, DAVID], [BRUNO]).appels;
    const faux = { ...tuyau, memeCamp: !tuyau.memeCamp };
    assert.equal(verdictDuRecit(tuyau, tuyau, false), 'C’était bien son indice.');
    assert.equal(verdictDuRecit(tuyau, faux, true), 'Ce n’était pas son indice.');
    assert.equal(
      verdictDuRecit(tuyau, faux, false),
      'Ce n’était pas son indice\u00a0: une erreur.',
    );
  });
});

it('les messages de la configuration nomment le jeu et ses bornes', () => {
  assert.ok(messageConfiguration('PAS_ASSEZ_DE_JOUEURS').includes('au moins 4 joueurs'));
  assert.ok(messageConfiguration('TROP_DE_JOUEURS').includes('8 joueurs au plus'));
});
