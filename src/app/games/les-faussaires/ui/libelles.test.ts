import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { formatDe } from '../domaine/format';
import {
  aideDesignation,
  aideDuChoix,
  aideDuree,
  annonceDuMatin,
  chapeauConfiguration,
  chapeauDesignation,
  chapeauDebat,
  chapeauEgalite,
  chapeauFin,
  conseilPourLeDebat,
  consigneConfirmation,
  consigneLecture,
  exempleDePartie,
  libelleApresDebat,
  libelleApresLecture,
  libelleAuteurs,
  libelleCamp,
  libelleReveler,
  libelleSuiteRevelation,
  libelleTempsRestant,
  libelleVoix,
  messageConfiguration,
  messageFinDuDebat,
  messageJoueursManquants,
  ouEnEstLaPartie,
  reglesDuJeu,
  texteDeLaConfirmation,
  texteDesPlusCrus,
  texteDuCamp,
  texteDuFaux,
  texteDuTelegramme,
  texteRevelation,
  titreConfirmation,
  titreDesignation,
  titreEgalite,
  titreFin,
  titreRevelation,
} from './libelles';

const A4 = formatDe(4);
const A5 = formatDe(5);
const A6 = formatDe(6);

const texteDesRegles = (nombre: number): string =>
  textesDesRegles(reglesDuJeu(nombre))
    .join('\n')
    .replace(/\u00a0/g, ' ');

/** Ce que disent les règles à toutes les tables. */
const COMMUN = [
  'le téléphone fait le tour',
  'lit en secret son camp : honnête ou faussaire',
  'un message court sur un autre joueur',
  'lit un télégramme faux, sans le savoir',
  'Tu es honnête : ton choix ne change rien',
  'en vrai ou en mentant',
  'Un seul téléphone suffit : pas de cartes, pas de matériel.',
  'Personne n’est éliminé',
  'ne parle jamais de toi',
  'Rien ne te prévient',
  'Le choix d’un honnête ne change rien',
  'lira un télégramme faux la nuit suivante',
  'Tout se dit, rien ne se montre',
  'Ni papier, ni crayon',
  'raconte à la fin qui a truqué quoi',
  'touche en secret le prénom d’un autre joueur',
  'À qui fais-tu le plus confiance ?',
  'La dernière nuit, personne ne touche de prénom',
  'Tout le monde a le droit de mentir, même un honnête',
  'dit le contraire de la vérité',
  'Et toi, tu as lu quoi ?',
  'parle chaque nuit d’une autre personne, tant que c’est possible',
  'Après ton choix, le téléphone te dit en secret ce qu’il change.',
];

const TOUTES_LES_TABLES = [4, 5, 6, 7, 8, 9, 10];

describe('les règles de Les faussaires', () => {
  it('commencent par le but du jeu, en une phrase', () => {
    const but = (nombre: number) => reglesDuJeu(nombre).but.replace(/\u00a0/g, ' ');
    assert.equal(
      but(4),
      'Les honnêtes doivent démasquer le seul faussaire, et lui doit faire accuser un honnête à sa place.',
    );
    assert.equal(
      but(5),
      'Les honnêtes doivent démasquer les deux faussaires, et les faussaires doivent faire accuser deux honnêtes.',
    );
    assert.equal(
      but(6),
      'Les honnêtes doivent démasquer les deux faussaires, et les faussaires doivent faire accuser deux honnêtes.',
    );
  });

  for (const nombre of TOUTES_LES_TABLES) {
    it(`à ${nombre}, se lisent facilement et disent tout ce que les tables ont en commun`, () => {
      assert.deepEqual(fautesDeLectureFacile(reglesDuJeu(nombre)), []);
      for (const morceau of COMMUN) {
        assert.ok(texteDesRegles(nombre).includes(morceau), morceau);
      }
    });

    it(`à ${nombre}, ne parlent ni de points, ni de classement, ni des autres tables`, () => {
      assert.doesNotMatch(texteDesRegles(nombre), /points?\b|classement/);
      assert.doesNotMatch(texteDesRegles(nombre), /\d|joueurs présents/);
    });

    it(`à ${nombre}, respectent la typographie française`, () => {
      for (const ligne of textesDesRegles(reglesDuJeu(nombre))) {
        assert.doesNotMatch(ligne, /['"]/, ligne);
        assert.doesNotMatch(ligne, /[^\u00a0][:;?!»]/, ligne);
      }
    });
  }

  it('à 6 et plus, disent le vote secret et les deux faussaires', () => {
    for (const morceau of [
      'vote en secret',
      'révèle le camp de la personne qui a le plus de voix',
      'trois nuits et trois votes au plus. Le troisième vote désigne toujours un vainqueur.',
      'se connaissent',
      'un ou deux télégrammes sont faux d’avance',
      'S’il peut y en avoir deux, il dit « un ou deux ».',
      'S’il touche l’autre faussaire, le téléphone truque un honnête au hasard.',
      'Son dernier truquage est annulé',
      'Les faussaires, eux, lisent toujours la vérité',
      'En cas d’égalité, la table tranche à main levée, sans les faussaires démasqués.',
      'c’est une erreur',
      'reste en jeu',
      'l’écran nomme la personne qui tranche',
      'Si les deux faussaires touchent le même honnête, un seul télégramme est faux.',
      'Il ne vote plus et ne truque plus rien',
      'Un faussaire démasqué parle toujours',
      'On ne l’accuse plus, et plus aucun télégramme ne parle de lui.',
    ]) {
      assert.ok(texteDesRegles(6).includes(morceau), morceau);
    }
    assert.doesNotMatch(texteDesRegles(6), /du doigt/);
    assert.equal(texteDesRegles(10), texteDesRegles(6));
  });

  it('disent que le second faussaire sait qui est déjà truqué, sauf à 4', () => {
    const regle = 'Le second faussaire lit sous son télégramme qui son complice a déjà truqué.';
    assert.ok(texteDesRegles(5).includes(regle));
    assert.ok(texteDesRegles(6).includes(regle));
    assert.ok(!texteDesRegles(4).includes('complice'));
  });

  it('à 5, disent le vote au doigt et le seul faux de la première nuit', () => {
    for (const morceau of [
      'chacun montre un autre joueur du doigt',
      'révèle le camp de la personne la plus montrée',
      'trois nuits et trois votes au plus. Le troisième vote désigne toujours un vainqueur.',
      'se connaissent',
      'un seul télégramme est faux d’avance',
      'S’il touche l’autre faussaire, le téléphone truque un honnête au hasard.',
      'Chaque matin, le téléphone annonce combien d’honnêtes ont lu un faux.',
      'S’il peut y en avoir deux, il dit « un ou deux ».',
      'Son dernier truquage est annulé',
      'la personne qui a parlé en premier choisit entre les plus montrés',
      'Si elle est elle-même à égalité, l’écran nomme une autre personne.',
      'c’est une erreur',
      'Il ne vote plus et ne truque plus rien',
    ]) {
      assert.ok(texteDesRegles(5).includes(morceau), morceau);
    }
    assert.doesNotMatch(texteDesRegles(5), /vote en secret|main levée|un ou deux télégrammes/);
  });

  it('à 4, disent le seul faussaire, les deux nuits et l’unique accusation', () => {
    for (const morceau of [
      'Un seul faussaire se cache',
      'Vous n’accusez qu’une seule fois',
      'deux nuits et deux débats',
      'puis un second débat',
      'chacun montre un autre joueur du doigt',
      'la personne qui a parlé en premier choisit entre les plus montrés',
      'Si elle est elle-même à égalité, l’écran nomme une autre personne.',
      'Chaque nuit, un seul télégramme est faux',
      'Le faussaire, lui, lit toujours la vérité',
    ]) {
      assert.ok(texteDesRegles(4).includes(morceau), morceau);
    }
    assert.doesNotMatch(texteDesRegles(4), /un honnête au moins/);
    assert.ok(texteDesRegles(5).includes('un honnête au moins lit un télégramme faux'));
    assert.doesNotMatch(texteDesRegles(4), /deux faussaires|les faussaires|seconde erreur/i);
  });
});

describe('l’exemple de partie', () => {
  it('raconte une partie avec autant de joueurs que la table, à 4, 5 et 6', () => {
    assert.match(exempleDePartie(4).intro, /^Alice, Bruno, Chloé et David jouent/);
    assert.match(exempleDePartie(5).intro, /^Alice, Bruno, Chloé, David et Emma jouent/);
    assert.match(exempleDePartie(6).intro, /^Alice, Bruno, Chloé, David, Emma et Farid jouent/);
    assert.deepEqual(exempleDePartie(10), exempleDePartie(6));
  });

  it('montre deux faussaires qui se répartissent les victimes, sauf à 4', () => {
    const texte = (nombre: number) => exempleDePartie(nombre).etapes.join(' ');
    for (const nombre of [5, 6]) {
      assert.match(texte(nombre), /par l’écran, touche le prénom de David/);
    }
    assert.doesNotMatch(texte(4), /par l’écran/);
  });

  it('à 4, montre comment une contradiction trahit le faussaire', () => {
    const texte = exempleDePartie(4).etapes.join(' ').replaceAll('\u00a0', ' ');
    assert.ok(texte.includes('un seul télégramme était faux'), texte);
    assert.ok(texte.includes('Si Alice est honnête, l’un des deux a menti'), texte);
  });

  it('cite l’annonce du matin telle que le téléphone la dit', () => {
    const texte = (nombre: number) => exempleDePartie(nombre).etapes.join(' ');
    assert.ok(texte(4).includes(annonceDuMatin('un')));
    assert.ok(texte(5).includes(annonceDuMatin('un')));
    for (const nombre of [5, 6]) {
      assert.ok(texte(nombre).includes(annonceDuMatin('un-ou-deux')));
    }
  });

  for (const nombre of [4, 5, 6]) {
    it(`à ${nombre}, tient en dix étapes au plus, et les honnêtes gagnent`, () => {
      const { etapes } = exempleDePartie(nombre);
      assert.ok(etapes.length >= 5 && etapes.length <= 10);
      assert.match(etapes.join(' '), /de bonne foi/);
      assert.match(etapes.at(-1) ?? '', /honnêtes gagnent/);
    });

    it(`à ${nombre}, garde la typographie française`, () => {
      const { intro, etapes } = exempleDePartie(nombre);
      for (const texte of [intro, ...etapes]) {
        assert.doesNotMatch(texte, /[^\u00a0\u202f][:?!»]/, texte);
        assert.doesNotMatch(texte, /'/, texte);
      }
    });
  }
});

describe('la configuration', () => {
  it('présente le jeu et sa durée pour la table', () => {
    assert.equal(
      chapeauConfiguration(4),
      'Chaque nuit, un télégramme te livre le camp de quelqu’un. Mais un faussaire en truque.',
    );
    assert.equal(
      chapeauConfiguration(5),
      'Chaque nuit, un télégramme te livre le camp de quelqu’un. Mais deux faussaires en truquent.',
    );
    assert.equal(chapeauConfiguration(8), chapeauConfiguration(5));
    assert.match(aideDuree(4), /^Compte dix minutes pour une partie\./);
    assert.match(aideDuree(5), /^Compte un quart d’heure pour une partie\./);
    assert.match(aideDuree(6), /^Compte une demi-heure pour une partie\./);
  });

  it('explique ce qui empêche de lancer la partie', () => {
    assert.equal(
      messageConfiguration('PAS_ASSEZ_DE_JOUEURS'),
      'Il faut au moins 4 joueurs pour jouer aux Faussaires.',
    );
    assert.equal(
      messageConfiguration('TROP_DE_JOUEURS'),
      'Les faussaires se jouent à 10 joueurs au plus.',
    );
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 4 joueurs pour jouer aux Faussaires. Ajoute ceux qui manquent.',
    );
  });
});

describe('la carte lue la nuit', () => {
  it('dit le camp, et nomme l’autre faussaire tant qu’il n’est pas démasqué', () => {
    assert.equal(texteDuCamp('honnete', null, false), 'Tu es honnête');
    assert.equal(texteDuCamp('faussaire', 'Emma', false), 'Tu es faussaire, avec Emma');
    assert.equal(texteDuCamp('faussaire', null, true), 'Tu es faussaire, et seul');
  });

  it('donne le télégramme en une phrase', () => {
    assert.equal(texteDuTelegramme('Paul', 'honnete'), 'Paul est honnête');
    assert.equal(texteDuTelegramme('Paul', 'faussaire'), 'Paul est faussaire');
  });

  it('dit en peu de mots si le télégramme est sûr et ce que fait le choix, en deux textes de même longueur', () => {
    const honnete = aideDuChoix('honnete', false);
    const faussaire = aideDuChoix('faussaire', false);
    assert.equal(honnete, 'Peut-être faux. Ton choix ne change rien.');
    assert.equal(faussaire, 'Toujours vrai. Choisis qui lira un faux.');
    assert.ok(Math.abs(honnete.length - faussaire.length) <= 5);
    assert.equal(aideDuChoix('honnete', true), 'Peut-être faux. Dernière nuit.');
    assert.equal(aideDuChoix('faussaire', true, 'Lucie'), 'Toujours vrai. Dernière nuit.');
    assert.equal(aideDuChoix('faussaire', true), 'Toujours vrai. Dernière nuit.');
  });

  it('dit au second faussaire qui son complice a déjà truqué, sans allonger la carte', () => {
    const second = aideDuChoix('faussaire', false, 'Lucie');
    assert.equal(second, 'Toujours vrai. Lucie lira déjà du faux.');
    assert.ok(Math.abs(second.length - aideDuChoix('honnete', false).length) <= 5);
  });

  it('donne un conseil pour le débat, aussi long pour un camp que pour l’autre', () => {
    const honnete = conseilPourLeDebat('honnete').replaceAll('\u00a0', ' ');
    const faussaire = conseilPourLeDebat('faussaire').replaceAll('\u00a0', ' ');
    assert.equal(honnete, 'Conseil : demande qui a lu quoi.');
    assert.equal(faussaire, 'Conseil : invente ton télégramme.');
    assert.ok(Math.abs(honnete.length - faussaire.length) <= 5);
  });

  it('confirme le choix : qui lira un faux, ou que rien ne change', () => {
    assert.equal(titreConfirmation(), 'Ton choix est noté');
    assert.equal(
      texteDeLaConfirmation('Lucie', null, A5),
      'La nuit prochaine, Lucie lira un faux.',
    );
    assert.equal(
      texteDeLaConfirmation('Lucie', 'Emma', A5),
      'Emma est avec toi. La nuit prochaine, Lucie lira un faux.',
    );
    assert.equal(
      texteDeLaConfirmation(null, null, A5),
      'Ton choix ne change rien. Il cache les faussaires.',
    );
    assert.equal(
      texteDeLaConfirmation(null, null, A4),
      'Ton choix ne change rien. Il cache le faussaire.',
    );
    assert.equal(consigneConfirmation('maintenir', false), 'Maintiens ici pour lire son effet');
    assert.equal(consigneConfirmation('toucher', true), 'Touche encore pour cacher son effet');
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
  it('annonce les faux de la nuit, sans trancher entre un et deux', () => {
    assert.equal(annonceDuMatin('un'), 'Cette nuit, un honnête a lu un faux télégramme.');
    assert.equal(
      annonceDuMatin('un-ou-deux'),
      'Cette nuit, un ou deux honnêtes ont lu un faux télégramme.',
    );
    assert.equal(annonceDuMatin(null), 'Le débat');
  });

  it('dit qui parle en premier, et comment la parole passe', () => {
    assert.equal(
      chapeauDebat('Paul'),
      'Paul raconte son télégramme, vrai ou inventé, puis demande à un autre\u00a0: «\u00a0Et toi, tu as lu quoi\u00a0?\u00a0»',
    );
  });

  it('dit où en est la partie', () => {
    assert.equal(
      ouEnEstLaPartie({ demasques: 0, erreurs: 0 }, A6, 'vote'),
      'Deux faussaires à démasquer. Vous avez droit à une seule erreur.',
    );
    assert.equal(
      ouEnEstLaPartie({ demasques: 1, erreurs: 0 }, A6, 'vote'),
      'Encore un faussaire à démasquer. Vous avez droit à une seule erreur.',
    );
    assert.equal(
      ouEnEstLaPartie({ demasques: 0, erreurs: 1 }, A6, 'vote'),
      'Deux faussaires à démasquer. À la prochaine erreur, ils ont gagné.',
    );
    assert.equal(
      ouEnEstLaPartie({ demasques: 1, erreurs: 1 }, A6, 'vote'),
      'Encore un faussaire à démasquer\u00a0: le prochain vote décide de tout.',
    );
  });

  it('à 4, dit ce qu’il reste avant l’unique accusation', () => {
    const debut = { demasques: 0, erreurs: 0 };
    assert.equal(
      ouEnEstLaPartie(debut, A4, 'nuit'),
      'Un seul faussaire se cache. Vous accuserez après la seconde nuit.',
    );
    assert.equal(
      ouEnEstLaPartie(debut, A4, 'vote'),
      'Un seul faussaire se cache. Vous n’avez qu’une accusation.',
    );
  });

  it('à 5, dit la même chose qu’à une grande table', () => {
    for (const bilan of [
      { demasques: 0, erreurs: 0 },
      { demasques: 1, erreurs: 1 },
    ]) {
      assert.equal(ouEnEstLaPartie(bilan, A5, 'vote'), ouEnEstLaPartie(bilan, A6, 'vote'));
    }
  });

  it('annonce la suite du débat : le vote, ou la nuit', () => {
    assert.equal(libelleApresDebat(1, 'vote'), 'Passer au vote');
    assert.equal(libelleApresDebat(1, 'nuit'), 'Commencer la nuit 2');
    assert.equal(messageFinDuDebat('vote'), 'Le temps est écoulé, place au vote.');
    assert.equal(messageFinDuDebat('nuit'), 'Le temps est écoulé, place à la nuit.');
  });

  it('au vote au doigt, dit quoi faire et qui tranche', () => {
    assert.equal(titreDesignation(), 'Qui est faussaire\u00a0?');
    assert.equal(
      chapeauDesignation([]),
      'Comptez jusqu’à trois, puis montrez tous un autre joueur du doigt. Touchez le plus montré.',
    );
    assert.equal(
      aideDesignation('Luc', 'Paul'),
      'En cas d’égalité, Luc tranche. Si Luc est à égalité, Paul tranche.',
    );
  });

  it('au vote au doigt, écarte de la désignation le faussaire démasqué', () => {
    assert.equal(
      chapeauDesignation(['Emma']),
      'Comptez jusqu’à trois, puis montrez tous un autre joueur du doigt, sauf Emma. Touchez le plus montré.',
    );
  });

  it('à 4, la révélation décide de tout', () => {
    assert.equal(
      texteRevelation('Paul', 'faussaire', { demasques: 1, erreurs: 0 }, A4),
      'Bien vu\u00a0: le faussaire est démasqué.',
    );
    assert.equal(
      texteRevelation('Paul', 'honnete', { demasques: 0, erreurs: 1 }, A4),
      'C’est une erreur\u00a0: le faussaire a gagné.',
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
      chapeauEgalite(3, 'Luc', []),
      '3 voix chacun. À trois, montrez tous l’un d’eux du doigt, puis touchez celui que la table désigne. S’il y a encore égalité, Luc tranche.',
    );
  });

  it('à égalité, écarte de la main levée les faussaires démasqués', () => {
    assert.equal(
      chapeauEgalite(2, 'Luc', ['Farid']),
      '2 voix chacun. À trois, montrez tous l’un d’eux du doigt, sauf Farid, puis touchez celui que la table désigne. S’il y a encore égalité, Luc tranche.',
    );
    assert.equal(
      chapeauEgalite(2, 'Luc', ['Farid', 'Emma']),
      '2 voix chacun. À trois, montrez tous l’un d’eux du doigt, sauf Farid et Emma, puis touchez celui que la table désigne. S’il y a encore égalité, Luc tranche.',
    );
  });

  it('révèle le camp du joueur désigné sans accorder à son genre', () => {
    assert.equal(titreRevelation('Paul', 'honnete'), 'Paul est honnête');
    assert.equal(titreRevelation('Paul', 'faussaire'), 'Paul est faussaire');
    assert.equal(
      texteRevelation('Paul', 'faussaire', { demasques: 1, erreurs: 0 }, A6),
      'Bien vu. Paul parle toujours, mais ne vote plus et ne truque plus rien. Son dernier truquage est annulé.',
    );
    assert.equal(
      texteRevelation('Paul', 'honnete', { demasques: 0, erreurs: 1 }, A6),
      'C’est une erreur. Paul reste en jeu, et tout le monde connaît désormais son camp.',
    );
    assert.equal(
      texteRevelation('Paul', 'faussaire', { demasques: 2, erreurs: 1 }, A6),
      'Bien vu\u00a0: les deux faussaires sont démasqués.',
    );
    assert.equal(
      texteRevelation('Paul', 'honnete', { demasques: 1, erreurs: 2 }, A6),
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
    assert.equal(titreFin('honnete', A6), 'Les honnêtes gagnent');
    assert.equal(titreFin('faussaire', A6), 'Les faussaires gagnent');
    assert.equal(chapeauFin(['Paul', 'Marie']), 'Les faussaires étaient Paul et Marie.');
    assert.equal(libelleCamp('honnete'), 'honnête');
  });

  it('à 4, parle du faussaire au singulier', () => {
    assert.equal(titreFin('honnete', A4), 'Les honnêtes gagnent');
    assert.equal(titreFin('faussaire', A4), 'Le faussaire gagne');
    assert.equal(chapeauFin(['Paul']), 'Le faussaire était Paul.');
    assert.equal(
      texteDesPlusCrus([{ prenom: 'Marie', camp: 'faussaire' }], 2, 1),
      'Les honnêtes se sont surtout fiés à Marie (2 fois)\u00a0: c’était le faussaire.',
    );
  });

  it('dit qui a truqué chaque faux télégramme', () => {
    assert.equal(texteDuFaux('Luc', 'Emma', 'honnete'), 'Luc a lu «\u00a0Emma est honnête\u00a0».');
    assert.equal(libelleAuteurs([], 1), 'C’était faux, truqué d’avance par le téléphone.');
    assert.equal(libelleAuteurs(['Paul'], 2), 'C’était faux, truqué par Paul pendant la nuit 1.');
    assert.equal(
      libelleAuteurs(['Paul', 'Marie'], 3),
      'C’était faux, truqué par Paul et Marie pendant la nuit 2.',
    );
  });

  it('nomme celui que la table a le plus cru, avec son camp', () => {
    assert.equal(
      texteDesPlusCrus([{ prenom: 'Marie', camp: 'faussaire' }], 5, 2),
      'Les honnêtes se sont surtout fiés à Marie (5 fois)\u00a0: c’était un des faussaires.',
    );
    assert.equal(
      texteDesPlusCrus([{ prenom: 'Luc', camp: 'honnete' }], 3, 2),
      'Les honnêtes se sont surtout fiés à Luc (3 fois), et ils avaient raison.',
    );
    assert.equal(
      texteDesPlusCrus(
        [
          { prenom: 'Luc', camp: 'honnete' },
          { prenom: 'Marie', camp: 'faussaire' },
        ],
        3,
        2,
      ),
      'Les honnêtes se sont surtout fiés à Luc et Marie (3 fois chacun).',
    );
  });

  it('ne dit rien quand la confiance s’est dispersée', () => {
    assert.equal(texteDesPlusCrus([{ prenom: 'Luc', camp: 'honnete' }], 1, 2), null);
    const quatre = ['A', 'B', 'C', 'D'].map((prenom) => ({ prenom, camp: 'honnete' as const }));
    assert.equal(texteDesPlusCrus(quatre, 2, 2), null);
  });
});
