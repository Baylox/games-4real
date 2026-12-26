import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { reglesDuPari } from '../../../shared/paris/libelles-paris';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import {
  aideModeToucher,
  bilanFin,
  chapeauLecture,
  consigneDuTour,
  consigneLecture,
  descriptionSons,
  descriptionToucheEnSilence,
  descriptionVibrations,
  etatDeLaPaire,
  exempleDePartie,
  libelleAccuser,
  libelleModeAffichage,
  libelleTemps,
  messageConfiguration,
  messageJoueursManquants,
  nomDeLaPaire,
  nomDeLaPiece,
  reglesDuJeu,
  resumeModeAffichage,
  texteAnnonce,
  texteSecret,
  titreFin,
  titreLecture,
  titrePassage,
  type CodeErreurConfiguration,
} from './libelles';

const NBSP = ' ';
const cite = (texte: string): string => `«${NBSP}${texte}${NBSP}»`;

describe('les règles de Échec et paire', () => {
  const regles = reglesDuJeu();
  const texte = textesDesRegles(regles)
    .join('\n')
    .replace(/\u00a0/g, ' ');

  it('commencent par le but du jeu, en une phrase', () => {
    assert.equal(
      regles.but.replace(/\u00a0/g, ' '),
      'Prends les deux pièces de la paire secrète de ton adversaire, ou fais-le mat.',
    );
  });

  it('expliquent le pari de la table, dans les détails seulement', () => {
    const section = regles.details.find(({ titre }) => titre === 'Le pari de la table');
    assert.equal(section?.lignes.length, reglesDuPari(true).lignes.length);
    assert.equal(texte.includes('comment la partie finit'), true);
  });

  it('se lisent facilement : peu d’étapes, des phrases courtes', () => {
    assert.deepEqual(fautesDeLectureFacile(regles), []);
  });

  it('n’oublient rien de ce qui change le jeu', () => {
    for (const morceau of [
      'tes deux tours, tes deux fous ou tes deux cavaliers',
      'à côté de l’échiquier',
      'touche ta moitié de l’écran : c’est à l’autre',
      'Avant de toucher ta moitié, touche « J’ai pris… »',
      '« Manqué »',
      '« Touché : plus qu’une »',
      '« Échec et paire »',
      'Prends la seconde, et tu gagnes',
      'Une fois par partie',
      '« J’accuse »',
      'une seule de ses pièces te suffit',
      'c’est ta paire qui devient fragile',
      'Les blancs commencent',
      'un pion ou une dame ne se déclare pas',
      'Les deux joueurs peuvent avoir la même',
      'garde le doigt sur le bouton',
      'un toucher la montre, un autre la cache',
      'sans déclarer ta prise ? Elle ne compte pas',
      'Une seule prise déclarée par tour',
      'deux au plus par type de pièce',
      'nomme le preneur',
      'connue de tous',
      'devient toujours une dame',
      'On accuse à son tour',
      'ni touchée, ni fragile',
      'Une prise déclarée ou une accusation par tour, pas les deux',
      'tant que le doute est permis, tu peux toucher « J’accuse »',
      'au moins deux types possibles',
      'Tu ne peux plus accuser : il te faut les deux',
      'Il n’y a pas de seconde accusation',
      'son type reste secret',
      'Avec la pendule',
      'S’il tombe à zéro, tu as perdu',
      'les temps ne s’affichent pas',
      '« Fin de partie »',
      'puis « Nulle ». Personne ne gagne',
      'Les paires, les prises et les accusations sont gardées',
      'la partie reprend en pause',
      '« Touché en silence »',
      '« Prise notée »',
      'Seul le joueur touché sait',
      'Sa paire reste secrète',
      'Chacun peut toujours accuser et être accusé',
    ]) {
      assert.ok(texte.includes(morceau), morceau);
    }
  });

  it('ne parlent ni de points ni de classement', () => {
    assert.doesNotMatch(texte, /points?\b|classement/);
  });

  it('respectent la typographie française', () => {
    for (const ligne of textesDesRegles(regles)) {
      assert.doesNotMatch(ligne, /['"]/, ligne);
      assert.doesNotMatch(ligne, /[^\u00a0][:;?!»]/, ligne);
    }
  });
});

describe('l’option et l’exemple d’Échec et paire', () => {
  it('décrit l’option « Touché en silence » : rien ne trahit une paire touchée', () => {
    assert.equal(
      descriptionToucheEnSilence(),
      `Le téléphone ne dit plus ${cite('Touché')}. Toute prise qui ne gagne pas s’annonce ${cite('Prise notée')}. Seul le joueur touché sait qu’on a visé juste. Sa paire reste secrète. Chacun peut toujours accuser et être accusé.`,
    );
  });

  it('raconte la partie de l’exemple, coup par coup', () => {
    const exemple = exempleDePartie();

    assert.equal(exemple.intro, 'Bruno joue contre Léa, qui a les blancs.');
    assert.deepEqual(exemple.etapes, [
      `Bruno a les fous comme paire, Léa a les tours. Chacun le voit en secret sur le téléphone.`,
      `Au 4ᵉ coup, Léa prend un cavalier et le déclare${NBSP}: ${cite('Manqué, Léa')}.`,
      `Il reste un doute${NBSP}: les tours ou les fous${NBSP}? Bruno garde ses fous collés à son roi. Au 9ᵉ coup, Léa touche ${cite('J’accuse : les fous').replace(' :', `${NBSP}:`)}.`,
      `Le téléphone répond${NBSP}: ${cite(`Accusation juste${NBSP}: la paire de Bruno est fragile`)}${NBSP}: une seule prise suffira.`,
      `Au 12ᵉ coup, Bruno prend une tour à Léa${NBSP}: ${cite(`Touché, Bruno${NBSP}: plus qu’une`)}.`,
      'Léa cache sa dernière tour derrière ses pions.',
      `Au 15ᵉ coup, Léa prend un fou${NBSP}: ${cite(`Échec et paire${NBSP}: Léa gagne`)}.`,
    ]);
  });
});

describe('libellés d’Échec et paire', () => {
  it('explique chaque erreur de configuration', () => {
    const attendus: Record<CodeErreurConfiguration, string> = {
      PAS_ASSEZ_DE_JOUEURS: 'Il faut au moins 2 joueurs pour jouer à Échec et paire.',
      DEUX_JOUEURS_ATTENDUS: 'Choisis un joueur pour les blancs et un pour les noirs.',
      PRENOM_VIDE: 'Un joueur n’a pas de prénom.',
      MEME_JOUEUR: 'Choisis deux joueurs différents.',
      TEMPS_INVALIDE: 'Choisis 1, 3, 5, 10, 15 ou 30 minutes.',
      AJOUT_INVALIDE: 'Choisis aucun ajout, 2 ou 5 secondes.',
      SILENCE_INVALIDE: `Coche ou décoche l’option ${cite('Touché en silence')}.`,
    };
    for (const [code, message] of Object.entries(attendus)) {
      assert.equal(messageConfiguration(code as CodeErreurConfiguration), message, code);
    }
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 2 joueurs pour jouer à Échec et paire. Ajoute ceux qui manquent.',
    );
  });

  it('nomme les pièces et les paires', () => {
    assert.deepEqual((['tour', 'fou', 'cavalier'] as const).map(nomDeLaPiece), [
      'Tour',
      'Fou',
      'Cavalier',
    ]);
    assert.deepEqual((['tour', 'fou', 'cavalier'] as const).map(nomDeLaPaire), [
      'les tours',
      'les fous',
      'les cavaliers',
    ]);
  });

  it('donne le choix du temps', () => {
    assert.equal(libelleTemps(true), 'Avec la pendule');
    assert.equal(libelleTemps(false), 'Sans limite de temps');
  });

  it('fait passer le téléphone, puis ne montre la paire qu’à l’appui', () => {
    assert.equal(titrePassage('Léa'), 'Passe le téléphone à Léa');
    assert.equal(titreLecture('Léa'), 'Léa, ta paire secrète');
    assert.equal(consigneLecture('maintenir', false), 'Maintiens ici pour voir ta paire');
    assert.equal(consigneLecture('maintenir', true), 'Relâche pour cacher ta paire');
    assert.equal(
      chapeauLecture('maintenir'),
      'Garde le doigt sur le bouton pour la voir. Tu peux la relire avant de passer le téléphone. Ensuite, elle ne se montre plus.',
    );
    assert.equal(texteSecret('fou'), 'Les fous');
  });

  it('avec l’affichage réglé sur « toucher », un toucher montre la paire, un autre la cache', () => {
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour voir ta paire');
    assert.equal(consigneLecture('toucher', true), 'Touche pour cacher ta paire');
    assert.equal(
      chapeauLecture('toucher'),
      'Touche le bouton pour la voir. Tu peux la relire avant de passer le téléphone. Ensuite, elle ne se montre plus.',
    );
  });

  it('décrit les deux façons de lire sa paire, comme à L’intrus', () => {
    assert.equal(libelleModeAffichage('maintenir'), 'Maintenir appuyé');
    assert.equal(libelleModeAffichage('toucher'), 'Toucher pour afficher, toucher pour cacher');
    assert.equal(resumeModeAffichage('maintenir'), 'Maintenir appuyé');
    assert.equal(resumeModeAffichage('toucher'), 'Toucher pour afficher');
    assert.equal(aideModeToucher(), 'La paire se cache d’elle-même après 30 secondes.');
  });

  it('annonce chaque prise et chaque accusation', () => {
    const prenoms = ['Léa', 'Bruno'];
    assert.equal(texteAnnonce({ effet: 'prise-notee', joueur: 0 }, prenoms), 'Prise notée, Léa');
    assert.equal(texteAnnonce({ effet: 'prise-notee', joueur: 1 }, prenoms), 'Prise notée, Bruno');
    assert.equal(texteAnnonce({ effet: 'rate', joueur: 0 }, prenoms), 'Manqué, Léa');
    assert.equal(texteAnnonce({ effet: 'rate', joueur: 1 }, prenoms), 'Manqué, Bruno');
    assert.equal(
      texteAnnonce({ effet: 'touche', joueur: 1 }, prenoms),
      `Touché, Bruno${NBSP}: plus qu’une`,
    );
    assert.equal(
      texteAnnonce({ effet: 'touche', joueur: 0 }, prenoms),
      `Touché, Léa${NBSP}: plus qu’une`,
    );
    assert.equal(
      texteAnnonce({ effet: 'bien-vu', joueur: 0 }, prenoms),
      `Accusation juste${NBSP}: la paire de Bruno est fragile`,
    );
    assert.equal(
      texteAnnonce({ effet: 'bien-vu', joueur: 1 }, ['Anne', 'Bruno']),
      `Accusation juste${NBSP}: la paire d’Anne est fragile`,
    );
    assert.equal(
      texteAnnonce({ effet: 'fausse-accusation', joueur: 0 }, prenoms),
      `Accusation fausse${NBSP}: la paire de Léa devient fragile`,
    );
    assert.equal(
      texteAnnonce({ effet: 'fausse-accusation', joueur: 1 }, ['Léa', 'Anne']),
      `Accusation fausse${NBSP}: la paire d’Anne devient fragile`,
    );
  });

  it('dit l’état de chaque paire sans jamais nommer une paire encore secrète', () => {
    assert.equal(etatDeLaPaire({ fragile: false, touchee: null }), 'Paire secrète');
    assert.equal(etatDeLaPaire({ fragile: true, touchee: null }), 'Paire fragile');
    assert.equal(etatDeLaPaire({ fragile: false, touchee: 'fou' }), `Touché${NBSP}: les fous`);
    assert.equal(etatDeLaPaire({ fragile: true, touchee: 'tour' }), `Touché${NBSP}: les tours`);
  });

  it('rappelle au joueur au trait qu’il déclare avant de finir son tour', () => {
    assert.equal(consigneDuTour(false), 'Une prise ou une accusation, pas les deux.');
    assert.equal(consigneDuTour(true), 'Paire adverse trouvée\u00a0: prends ses deux pièces.');
  });

  it('compte les accusations restantes sur « J’accuse »', () => {
    assert.equal(libelleAccuser(1), 'J’accuse (1)');
    assert.equal(libelleAccuser(0), 'J’accuse (0)');
  });

  it('dit comment la partie s’est finie', () => {
    assert.equal(titreFin('paire', 'Léa'), `Échec et paire${NBSP}: Léa gagne`);
    assert.equal(titreFin('temps', 'Léa'), 'Léa gagne au temps');
    assert.equal(titreFin('mat', 'Bruno'), 'Bruno gagne');
    assert.equal(titreFin('nulle', null), 'Nulle');
    assert.equal(bilanFin('paire', 'Léa', 'Bruno'), 'Léa a pris la paire de Bruno.');
    assert.equal(bilanFin('paire', 'Bruno', 'Anne'), 'Bruno a pris la paire d’Anne.');
    assert.equal(bilanFin('temps', 'Léa', 'Bruno'), 'Le temps de Bruno est tombé à zéro.');
    assert.equal(bilanFin('mat', 'Léa', 'Bruno'), 'Mat ou abandon, sur l’échiquier.');
    assert.equal(bilanFin('nulle', null, null), 'Personne ne gagne.');
  });

  it('décrit les sons et les vibrations', () => {
    assert.equal(
      descriptionSons(),
      'Un son au « Touché », à chaque accusation et à la victoire ; avec la pendule, un bip à chaque seconde, sous les 10 dernières.'
        .replace('« ', `«${NBSP}`)
        .replace(' »', `${NBSP}»`)
        .replace(' ;', `${NBSP};`),
    );
    assert.equal(
      descriptionVibrations(),
      'Le téléphone vibre au « Touché », à chaque accusation, à la victoire et quand un temps tombe à zéro.'
        .replace('« ', `«${NBSP}`)
        .replace(' »', `${NBSP}»`),
    );
  });
});
