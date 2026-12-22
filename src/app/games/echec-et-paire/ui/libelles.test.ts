import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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

describe('règles d’Échec et paire', () => {
  it('affiche les règles de l’issue, la règle en une phrase d’abord', () => {
    assert.deepEqual(reglesDuJeu(), [
      `Chacun a en secret une paire (ses tours, ses fous ou ses cavaliers)${NBSP}: le premier qui prend les deux pièces de la paire adverse, ou qui fait mat, gagne.`,
      `On joue une vraie partie d’échecs sur un vrai échiquier, le téléphone posé à côté${NBSP}: il garde les secrets, compte les prises et tranche les accusations.`,
      `Le téléphone tire en secret la paire de chacun parmi les tours, les fous et les cavaliers (tirages indépendants${NBSP}: deux joueurs peuvent avoir la même). Chacun la découvre à son tour, en gardant le doigt appuyé sur le bouton, ou d’un toucher pour l’afficher et d’un autre pour la cacher si l’affichage du mot est réglé ainsi.`,
      `Deux joueurs choisis parmi les joueurs présents, l’un avec les blancs, l’autre avec les noirs. Les blancs commencent${NBSP}; on touche sa moitié de l’écran pour finir son tour.`,
      `Après avoir pris une tour, un fou ou un cavalier, on le déclare avec ${cite('J’ai pris…')} avant de finir son tour${NBSP}; sinon la prise ne compte pas. Une seule prise déclarée par tour, et pas plus de deux par type de pièce.`,
      `À la première pièce de la paire prise, le téléphone annonce ${cite(`Touché${NBSP}: plus qu’une`)} en nommant le preneur, et la paire devient connue de tous. À la deuxième, le preneur gagne${NBSP}: ${cite(`Échec et paire`)} Le mat gagne aussi, comme aux échecs.`,
      `Une fois par partie, à son tour, on peut toucher ${cite('J’accuse')} et nommer un type de pièce. Juste${NBSP}: la paire adverse devient fragile, une seule prise suffit. Faux${NBSP}: c’est sa propre paire qui devient fragile, sans que son type soit révélé.`,
      `Pour accuser, ta paire doit être intacte${NBSP}: ni fragile, ni touchée.`,
      `Une prise ou une accusation par tour, pas les deux${NBSP}: après ${cite('J’ai pris…')}, ${cite('J’accuse')} attend le tour suivant, et inversement.`,
      'Un pion qui arrive au bout devient toujours une dame.',
      `Avec la pendule, chacun a son temps, comme à La pendule d’échecs${NBSP}: s’il tombe à zéro, on a perdu. Sans limite de temps, les temps ne s’affichent pas.`,
      `Mat, abandon ou nulle${NBSP}: on touche ${cite('Fin de partie')}. La victoire rapporte 3 points au classement de la soirée${NBSP}; une nulle ne compte pas.`,
      `Si la page est rechargée, les paires, les prises et les accusations sont gardées${NBSP}; avec la pendule, le temps écoulé est décompté et la partie reprend en pause.`,
      `Option ${cite('Touché en silence')}${NBSP}: ${descriptionToucheEnSilence()}`,
    ]);
  });

  it('décrit l’option « Touché en silence » : rien ne trahit une paire touchée', () => {
    assert.equal(
      descriptionToucheEnSilence(),
      `Le téléphone ne dit plus ${cite('Touché')}${NBSP}: toute prise qui ne gagne pas s’annonce ${cite('Prise notée')}, et seul le joueur touché sait qu’on a visé juste. Sa paire reste secrète${NBSP}: chacun peut toujours accuser et être accusé.`,
    );
  });

  it('raconte la partie de l’exemple, coup par coup', () => {
    const exemple = exempleDePartie();

    assert.equal(exemple.intro, 'Bruno joue contre Léa, qui a les blancs.');
    assert.deepEqual(exemple.etapes, [
      `Bruno a les fous comme paire, Léa a les tours. Chacun le voit en secret sur le téléphone.`,
      `Au 4ᵉ coup, Léa prend un cavalier et le déclare${NBSP}: ${cite('Manqué, Léa')}.`,
      `Au 9ᵉ coup, Bruno garde ses fous collés à son roi. Léa touche ${cite('J’accuse : les fous').replace(' :', `${NBSP}:`)}.`,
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
      `Garde le doigt appuyé sur le bouton pour la voir, et retiens-la bien${NBSP}: le téléphone ne la remontrera qu’à la fin.`,
    );
    assert.equal(texteSecret('fou'), 'Les fous');
  });

  it('avec l’affichage réglé sur « toucher », un toucher montre la paire, un autre la cache', () => {
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour voir ta paire');
    assert.equal(consigneLecture('toucher', true), 'Touche pour cacher ta paire');
    assert.equal(
      chapeauLecture('toucher'),
      `Touche le bouton pour la voir, touche-le encore pour la cacher, et retiens-la bien${NBSP}: le téléphone ne la remontrera qu’à la fin.`,
    );
  });

  it('décrit les deux façons de lire sa paire, comme à L’intrus', () => {
    assert.equal(libelleModeAffichage('maintenir'), 'Maintenir appuyé');
    assert.equal(libelleModeAffichage('toucher'), 'Toucher pour afficher, toucher pour cacher');
    assert.equal(resumeModeAffichage('maintenir'), 'Maintenir appuyé');
    assert.equal(resumeModeAffichage('toucher'), 'Toucher pour afficher');
    assert.equal(aideModeToucher(), 'La paire se cache d’elle-même après 10 secondes.');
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
    assert.equal(
      consigneDuTour(),
      'Une prise ou une accusation, pas les deux, avant de finir ton tour.',
    );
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
