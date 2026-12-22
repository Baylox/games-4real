import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  aideDuChoix,
  chapeauDebat,
  chapeauEgalite,
  chapeauFin,
  consigneLecture,
  exempleDePartie,
  libelleApresLecture,
  libelleAuteurs,
  libelleCamp,
  libelleReveler,
  libelleSuiteRevelation,
  libelleTempsRestant,
  libelleVoix,
  messageConfiguration,
  messageJoueursManquants,
  ouEnEstLaPartie,
  reglesDuJeu,
  texteDesPlusCrus,
  texteDuCamp,
  texteDuFaux,
  texteDuTelegramme,
  texteRevelation,
  titreEgalite,
  titreFin,
  titreRevelation,
} from './libelles';

const TOUTES_LES_REGLES = reglesDuJeu().join('\n');

it('les règles des Faussaires ne parlent ni de points ni de classement', () => {
  assert.doesNotMatch(TOUTES_LES_REGLES, /points?\b|classement/);
});

describe('les règles affichées', () => {
  it('commencent par la règle en une phrase', () => {
    assert.equal(
      reglesDuJeu()[0],
      'Deux faussaires se cachent parmi vous\u00a0: démasquez-les tous les deux. À la seconde erreur, ils ont gagné.',
    );
  });

  it('disent tout ce qui change le jeu', () => {
    for (const morceau of [
      'De 6 à 10 joueurs',
      'personne n’est éliminé',
      'trois nuits et trois votes au plus',
      'jamais de toi',
      'sans que son lecteur le sache',
      'un ou deux',
      'Les faussaires, eux, lisent toujours la vérité',
      'à qui il fait le plus confiance',
      'lira un télégramme faux la nuit suivante',
      'vrai ou inventé',
      'ni papier ni crayon',
      'à main levée',
      'ne vote plus et ne truque plus rien',
      'raconte à la fin qui a truqué quoi',
    ]) {
      assert.ok(TOUTES_LES_REGLES.includes(morceau), morceau);
    }
  });

  it('racontent une partie en dix étapes au plus, avec les deux faussaires démasqués', () => {
    const { intro, etapes } = exempleDePartie();
    assert.match(intro, /Alice, Bruno, Chloé, David, Emma et Farid/);
    assert.ok(etapes.length >= 6 && etapes.length <= 10);
    assert.match(etapes.join(' '), /de bonne foi/);
    assert.match(etapes.at(-1) ?? '', /honnêtes gagnent/);
  });

  it('gardent la typographie française : une espace insécable avant « : », « ? » et « ! »', () => {
    const { intro, etapes } = exempleDePartie();
    for (const texte of [...reglesDuJeu(), intro, ...etapes]) {
      assert.doesNotMatch(texte, /[^\u00a0\u202f][:?!»]/, texte);
      assert.doesNotMatch(texte, /'/, texte);
    }
  });
});

describe('la configuration', () => {
  it('explique ce qui empêche de lancer la partie', () => {
    assert.equal(
      messageConfiguration('PAS_ASSEZ_DE_JOUEURS'),
      'Il faut au moins 6 joueurs pour jouer aux Faussaires.',
    );
    assert.equal(
      messageConfiguration('TROP_DE_JOUEURS'),
      'Les faussaires se jouent à 10 joueurs au plus.',
    );
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 6 joueurs pour jouer aux Faussaires. Ajoute ceux qui manquent.',
    );
  });
});

describe('la carte lue la nuit', () => {
  it('dit le camp, et nomme l’autre faussaire tant qu’il n’est pas démasqué', () => {
    assert.equal(texteDuCamp('honnete', null, false), 'Tu es honnête');
    assert.equal(texteDuCamp('faussaire', 'Emma', false), 'Tu es faussaire, avec Emma');
    assert.equal(texteDuCamp('faussaire', null, true), 'Tu es faussaire, et seul à présent');
  });

  it('donne le télégramme en une phrase', () => {
    assert.equal(texteDuTelegramme('Paul', 'honnete'), 'Paul est honnête');
    assert.equal(texteDuTelegramme('Paul', 'faussaire'), 'Paul est faussaire');
  });

  it('dit à chacun l’effet de son choix, en deux phrases de même longueur ou presque', () => {
    const honnete = aideDuChoix('honnete', false);
    const faussaire = aideDuChoix('faussaire', false);
    assert.match(honnete, /ne changera rien/);
    assert.match(faussaire, /lira du faux/);
    assert.ok(Math.abs(honnete.length - faussaire.length) <= 12);
    assert.equal(aideDuChoix('honnete', true), aideDuChoix('faussaire', true));
  });

  it('adapte la consigne au mode de lecture', () => {
    assert.equal(consigneLecture('maintenir', false), 'Maintiens ici pour lire ton télégramme');
    assert.equal(consigneLecture('maintenir', true), 'Relâche pour cacher ton télégramme');
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour lire ton télégramme');
    assert.equal(consigneLecture('toucher', true), 'Touche encore pour cacher ton télégramme');
  });

  it('annonce la suite : le choix, le joueur suivant ou le débat', () => {
    assert.equal(libelleApresLecture(false, false), 'C’est lu');
    assert.equal(libelleApresLecture(true, false), 'Joueur suivant');
    assert.equal(libelleApresLecture(true, true), 'Commencer le débat');
  });
});

describe('le jour', () => {
  it('dit qui parle en premier', () => {
    assert.equal(
      chapeauDebat('Paul'),
      'Paul raconte son télégramme en premier, puis chacun à son tour, vrai ou inventé. Ensuite, débattez.',
    );
  });

  it('dit où en est la partie', () => {
    assert.equal(
      ouEnEstLaPartie({ demasques: 0, erreurs: 0 }),
      'Deux faussaires à démasquer. Vous avez droit à une seule erreur.',
    );
    assert.equal(
      ouEnEstLaPartie({ demasques: 1, erreurs: 0 }),
      'Encore un faussaire à démasquer. Vous avez droit à une seule erreur.',
    );
    assert.equal(
      ouEnEstLaPartie({ demasques: 0, erreurs: 1 }),
      'Deux faussaires à démasquer. À la prochaine erreur, ils ont gagné.',
    );
    assert.equal(
      ouEnEstLaPartie({ demasques: 1, erreurs: 1 }),
      'Encore un faussaire à démasquer\u00a0: le prochain vote décide de tout.',
    );
  });

  it('compte le temps en minutes et secondes', () => {
    assert.equal(libelleTempsRestant(240), '4:00');
    assert.equal(libelleTempsRestant(65), '1:05');
  });

  it('accorde les voix', () => {
    assert.equal(libelleVoix(1), '1 voix');
    assert.equal(libelleVoix(3), '3 voix');
  });

  it('départage les ex æquo à main levée, et nomme qui tranche', () => {
    assert.equal(titreEgalite(['Paul', 'Marie']), 'Égalité entre Paul et Marie');
    assert.equal(
      chapeauEgalite(3, 'Luc'),
      '3 voix chacun. À trois, montrez tous l’un d’eux du doigt, puis touchez celui que la table désigne. S’il y a encore égalité, Luc tranche.',
    );
  });

  it('révèle le camp du joueur désigné sans accorder à son genre', () => {
    assert.equal(titreRevelation('Paul', 'honnete'), 'Paul est honnête');
    assert.equal(titreRevelation('Paul', 'faussaire'), 'Paul est faussaire');
    assert.equal(
      texteRevelation('Paul', 'faussaire', { demasques: 1, erreurs: 0 }),
      'Bien vu. Paul ne vote plus et ne truque plus rien, mais parle toujours.',
    );
    assert.equal(
      texteRevelation('Paul', 'honnete', { demasques: 0, erreurs: 1 }),
      'C’est une erreur. Paul reste en jeu, et tout le monde connaît désormais son camp.',
    );
    assert.equal(
      texteRevelation('Paul', 'faussaire', { demasques: 2, erreurs: 1 }),
      'Bien vu\u00a0: les deux faussaires sont démasqués.',
    );
    assert.equal(
      texteRevelation('Paul', 'honnete', { demasques: 1, erreurs: 2 }),
      'C’est la seconde erreur\u00a0: les faussaires ont gagné.',
    );
  });

  it('invite à révéler le camp, avec l’élision', () => {
    assert.equal(libelleReveler('Paul'), 'Révéler le camp de Paul');
    assert.equal(libelleReveler('Emma'), 'Révéler le camp d’Emma');
  });

  it('annonce la nuit suivante, ou l’histoire de la partie', () => {
    assert.equal(libelleSuiteRevelation(1, false), 'Commencer la nuit 2');
    assert.equal(libelleSuiteRevelation(3, true), 'Voir toute l’histoire');
  });
});

describe('le récit de la fin', () => {
  it('nomme le camp vainqueur et les faussaires', () => {
    assert.equal(titreFin('honnete'), 'Les honnêtes gagnent');
    assert.equal(titreFin('faussaire'), 'Les faussaires gagnent');
    assert.equal(chapeauFin(['Paul', 'Marie']), 'Les faussaires étaient Paul et Marie.');
    assert.equal(libelleCamp('honnete'), 'honnête');
  });

  it('dit qui a truqué chaque faux télégramme', () => {
    assert.equal(texteDuFaux('Luc', 'Emma', 'honnete'), 'Luc a lu «\u00a0Emma est honnête\u00a0».');
    assert.equal(libelleAuteurs([]), 'C’était faux, truqué d’avance.');
    assert.equal(libelleAuteurs(['Paul']), 'C’était faux, truqué par Paul.');
    assert.equal(
      libelleAuteurs(['Paul', 'Marie']),
      'C’était faux, truqué par Paul et Marie à la fois.',
    );
  });

  it('nomme celui que la table a le plus cru, avec son camp', () => {
    assert.equal(
      texteDesPlusCrus([{ prenom: 'Marie', camp: 'faussaire' }], 5),
      'Les honnêtes se sont surtout fiés à Marie (5 fois)\u00a0: c’était un des faussaires.',
    );
    assert.equal(
      texteDesPlusCrus([{ prenom: 'Luc', camp: 'honnete' }], 3),
      'Les honnêtes se sont surtout fiés à Luc (3 fois), et ils avaient raison.',
    );
    assert.equal(
      texteDesPlusCrus(
        [
          { prenom: 'Luc', camp: 'honnete' },
          { prenom: 'Marie', camp: 'faussaire' },
        ],
        3,
      ),
      'Les honnêtes se sont surtout fiés à Luc et Marie (3 fois chacun).',
    );
  });

  it('ne dit rien quand la confiance s’est dispersée', () => {
    assert.equal(texteDesPlusCrus([{ prenom: 'Luc', camp: 'honnete' }], 1), null);
    const quatre = ['A', 'B', 'C', 'D'].map((prenom) => ({ prenom, camp: 'honnete' as const }));
    assert.equal(texteDesPlusCrus(quatre, 2), null);
  });
});
