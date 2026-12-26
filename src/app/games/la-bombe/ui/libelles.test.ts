import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM, MANCHES_POSSIBLES } from '../domaine/configuration';
import { DUREES_DE_MECHE } from '../domaine/meche';
import { CHANCE_DE_DEMI_TOUR } from '../domaine/passage';
import {
  POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE,
  POINTS_PAR_EXPLOSION_EVITEE,
  pointsDeLaPartie,
} from '../domaine/points';
import type { CodeErreur } from '../domaine/types';
import {
  aideDemiTour,
  aideDerniereMancheExplosive,
  annonceDemiTour,
  aideManches,
  annonceDepartage,
  annonceDerniereMancheExplosive,
  annonceExAequo,
  annonceSuivant,
  bilanFin,
  consigneApresExplosion,
  consignePassage,
  descriptionSons,
  descriptionVibrations,
  libelleExplosions,
  libelleManche,
  libelleMeche,
  libelleNombreDeManches,
  libelleSuiteExplosion,
  messageConfiguration,
  messageJoueursManquants,
  pointsDeLaManche,
  exempleDePartie,
  reglesDuJeu,
  resumeFamilles,
  sortieDuDepartage,
  suiteDuDepartage,
  texteExplosion,
  titreExplosion,
  titreFin,
  titrePassage,
  tourDe,
} from './libelles';

describe('les règles de La bombe', () => {
  const regles = reglesDuJeu();
  const texte = textesDesRegles(regles)
    .join('\n')
    .replace(/\u00a0/g, ' ');

  it('commencent par le but du jeu, en une phrase', () => {
    assert.equal(
      regles.but.replace(/\u00a0/g, ' '),
      'Ne tiens pas le téléphone quand la bombe explose.',
    );
  });

  it('se lisent facilement : peu d’étapes, des phrases courtes', () => {
    assert.deepEqual(fautesDeLectureFacile(regles), []);
  });

  it('n’oublient rien de ce qui change le jeu', () => {
    for (const morceau of [
      'lit à voix haute le thème',
      'la mèche ne brûle pas encore',
      'Le thème reste affiché',
      'Celui qui tient le téléphone dit à voix haute un mot qui va avec le thème',
      'touche « Passé ! »',
      'le premier de la liste des joueurs commence',
      'Tant qu’il ne trouve rien, il garde le téléphone',
      'Tu ne trouves rien ? Garde le téléphone',
      'On ne passe jamais son tour',
      'En cas de doute, il est accepté',
      'une fois « Passé ! » touché, c’est trop tard pour refuser',
      'même si tu as encore le téléphone en main',
      'le donne à son voisin, qui fait pareil',
      'celui qui tient le téléphone perd la manche',
      'Tous les autres marquent 1 point',
      'Le perdant commence la manche suivante',
      'celui qui a le plus de points gagne',
      'Un mot déjà dit dans la manche ne compte pas',
      'La table juge si un mot va avec le thème',
      'garde le téléphone et cherche un autre mot',
      'une excuse pour arriver en retard',
      'tiré au sort dans les familles cochées',
      'Tu peux écrire tes propres thèmes avant la partie : touche « Thèmes de la famille »',
      'ne revient pas tant qu’il en reste d’autres',
      'entre 20 et 60 secondes',
      'La mèche courte brûle entre 10 et 30 secondes',
      'Rien à l’écran ne dit quand elle va sauter',
      'Le tic-tac garde le même rythme',
      'ne dit rien du temps qui reste',
      'téléphone verrouillé, appel, retour arrière',
      '« Abandonner la partie »',
      'elle repart avec le temps qui lui restait, toujours secret',
      'La dernière manche rapporte 2 points à chaque joueur épargné au lieu de 1',
      'ne fois sur cinq',
      'dit à qui rendre le téléphone',
      'Le sens reste inversé jusqu’au prochain demi-tour',
      'Chaque manche repart dans le sens de la tablée',
      'De 3 à 12 joueurs, dans l’ordre de la tablée',
      'En 3, 5 ou 10 manches',
      'Si plusieurs joueurs sont en tête, eux seuls jouent une manche de départage',
      'jusqu’à ce qu’il n’en reste qu’un',
      'Le départage ne rapporte aucun point',
      'Si tout le monde est à égalité, pas de départage',
    ]) {
      assert.ok(texte.includes(morceau), morceau);
    }
  });

  it('respectent la typographie française', () => {
    for (const ligne of textesDesRegles(regles)) {
      assert.doesNotMatch(ligne, /['"]/, ligne);
      assert.doesNotMatch(ligne, /[^\u00a0][:;?!»]/, ligne);
    }
  });
});

describe('la partie en exemple', () => {
  const { intro, etapes } = exempleDePartie();

  it('se lit facilement', () => {
    assert.deepEqual(
      fautesDeLectureFacile({ but: intro, etapes: [], details: [{ titre: '', lignes: etapes }] }),
      [],
    );
  });

  it('compte les points comme le jeu : Chloé, Bruno, puis encore Chloé', () => {
    const [alice, bruno, chloe] = pointsDeLaPartie(3, [2, 1, 2]);
    assert.ok(
      etapes.at(-1)?.startsWith(`Alice a ${alice} points, Bruno ${bruno} et Chloé ${chloe}.`),
    );
  });
});

describe('les nombres des règles, tirés du jeu', () => {
  const texte = textesDesRegles(reglesDuJeu())
    .join('\n')
    .replace(/\u00a0/g, ' ');

  it('suivent les deux mèches, les points, le demi-tour, les joueurs et les manches', () => {
    const { normale, courte } = DUREES_DE_MECHE;
    for (const { minimum, maximum } of [normale, courte]) {
      assert.ok(texte.includes(`entre ${minimum / 1000} et ${maximum / 1000} secondes`));
    }
    assert.equal(POINTS_PAR_EXPLOSION_EVITEE, 1);
    assert.equal(POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE, 2);
    assert.equal(CHANCE_DE_DEMI_TOUR, 1 / 5);
    assert.ok(texte.includes(`De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs`));
    assert.deepEqual([...MANCHES_POSSIBLES], [3, 5, 10]);
  });
});

describe('les options, sous leur case et à l’écran', () => {
  it('expliquent « Dernière manche explosive » et « Demi-tour »', () => {
    assert.equal(
      aideDerniereMancheExplosive(),
      'La dernière manche rapporte 2 points à chaque joueur épargné au lieu de 1.',
    );
    assert.equal(
      aideDemiTour(),
      'Au hasard, une fois sur cinq, «\u00a0Passé\u00a0!\u00a0» inverse le sens du passage.',
    );
    assert.equal(
      annonceDerniereMancheExplosive(),
      'Dernière manche\u00a0: 2 points pour chaque épargné',
    );
    assert.equal(annonceDemiTour(), 'Demi-tour');
  });
});

describe('libellés de la configuration', () => {
  it('accorde le nombre de manches', () => {
    assert.equal(libelleNombreDeManches(3), '3 manches');
    assert.equal(libelleNombreDeManches(10), '10 manches');
  });

  it('dit ce que dure une manche, selon la mèche choisie', () => {
    assert.equal(
      aideManches('normale'),
      'Une manche dure de 20 à 60 secondes, le temps que la mèche brûle.',
    );
    assert.equal(
      aideManches('courte'),
      'Une manche dure de 10 à 30 secondes, le temps que la mèche brûle.',
    );
  });

  it('nomme les deux mèches', () => {
    assert.equal(libelleMeche('normale'), 'Normale');
    assert.equal(libelleMeche('courte'), 'Courte');
  });

  it('dit combien de joueurs il faut quand il en manque', () => {
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 3 joueurs pour jouer à La bombe. Ajoute ceux qui manquent.',
    );
  });

  it('a un message clair pour chaque erreur de configuration', () => {
    const codes: CodeErreur[] = [
      'PAS_ASSEZ_DE_JOUEURS',
      'TROP_DE_JOUEURS',
      'PRENOM_VIDE',
      'PRENOM_EN_DOUBLE',
      'NOMBRE_DE_MANCHES_INVALIDE',
      'AUCUN_THEME',
      'AUCUNE_FAMILLE',
      'MECHE_INVALIDE',
      'DERNIERE_MANCHE_INVALIDE',
      'DEMI_TOUR_INVALIDE',
    ];
    const messages = codes.map(messageConfiguration);

    assert.equal(messages[0], 'Il faut au moins 3 joueurs pour jouer à La bombe.');
    assert.equal(messages[1], 'La bombe se joue à 12 joueurs au plus.');
    assert.equal(messages[6], 'Coche au moins une famille de thèmes pour lancer la partie.');
    assert.equal(messages[7], 'Choisis la mèche normale ou la courte.');
    assert.equal(messages[8], 'Coche ou décoche «\u00a0Dernière manche explosive\u00a0».');
    assert.equal(messages[9], 'Coche ou décoche «\u00a0Demi-tour\u00a0».');
    for (const message of messages) {
      assert.ok(message.length > 0);
      assert.doesNotMatch(message, /[A-Z]{2,}_/);
    }
  });

  it('résume les familles de thèmes cochées', () => {
    assert.equal(resumeFamilles(['À table', 'Voyages', 'Souvenirs'], 3), 'Toutes les familles');
    assert.equal(resumeFamilles(['À table', 'Souvenirs'], 9), '2 familles');
    assert.equal(resumeFamilles(['Souvenirs'], 9), 'Souvenirs');
    assert.equal(resumeFamilles([], 9), 'Aucune famille');
  });

  it('décrit les sons du jeu', () => {
    assert.equal(
      descriptionSons(),
      'Un tic-tac pendant que la mèche brûle, et une détonation à la fin.',
    );
  });

  it('décrit la vibration du jeu', () => {
    assert.equal(descriptionVibrations(), 'Le téléphone vibre quand la bombe explose.');
  });
});

describe('libellés de la manche', () => {
  it('invite à passer le téléphone au joueur qui commence', () => {
    assert.equal(titrePassage('Bruno'), 'Passe le téléphone à Bruno');
    assert.equal(
      consignePassage('Bruno'),
      'Bruno, quand tout le monde écoute, touche «\u00a0Voir le thème\u00a0» et lis-le à voix haute.',
    );
  });

  it('situe la manche dans la partie', () => {
    assert.equal(libelleManche(1, 5), 'Manche 1 sur 5');
    assert.equal(libelleManche(10, 10), 'Manche 10 sur 10');
  });

  it('nomme la manche de départage', () => {
    assert.equal(libelleManche(3, 3, true), 'Manche de départage');
  });

  it('annonce le départage au passage du téléphone, et qui le joue', () => {
    assert.equal(
      annonceDepartage(['Bruno', 'Chloé']),
      'Départage entre Bruno et Chloé\u00a0: le dernier qui reste gagne la partie.',
    );
  });

  it('dit à qui c’est le tour et à qui passer le téléphone', () => {
    assert.equal(tourDe('Marie-Christine'), 'À toi, Marie-Christine');
    assert.equal(annonceSuivant('Chloé'), 'Puis passe le téléphone à Chloé.');
  });
});

describe('libellés de l’explosion', () => {
  it('annonce l’explosion d’un mot', () => {
    assert.equal(titreExplosion(), 'La bombe a explosé');
  });

  it('dit dans quelles mains la bombe a explosé, avec l’élision devant une voyelle', () => {
    assert.equal(texteExplosion('Bruno'), 'Elle était dans les mains de Bruno.');
    assert.equal(texteExplosion('Emma'), 'Elle était dans les mains d’Emma.');
    assert.equal(texteExplosion('Hugo'), 'Elle était dans les mains d’Hugo.');
  });

  it('donne les points de la manche à tous les autres', () => {
    assert.equal(pointsDeLaManche(['Alice', 'Chloé'], 1), '1 point pour Alice et Chloé.');
    assert.equal(
      pointsDeLaManche(['Alice', 'Chloé', 'David'], 1),
      '1 point pour Alice, Chloé et David.',
    );
    assert.equal(pointsDeLaManche(['Alice', 'Chloé'], 2), '2 points pour Alice et Chloé.');
  });

  it('propose la manche suivante, ou les résultats après la dernière', () => {
    assert.equal(libelleSuiteExplosion(false), 'Manche suivante');
    assert.equal(libelleSuiteExplosion(true), 'Voir les résultats');
  });

  it('rappelle que le perdant commence la manche suivante, sauf après la dernière', () => {
    assert.equal(consigneApresExplosion('Bruno', false), 'Bruno commence la manche suivante.');
    assert.equal(consigneApresExplosion('Bruno', true), 'C’était la dernière manche.');
  });

  it('annonce le départage des ex æquo après la dernière manche', () => {
    assert.equal(
      annonceExAequo(['Bruno', 'Chloé', 'David']),
      'Bruno, Chloé et David sont ex æquo en tête\u00a0: le départage les attend.',
    );
  });

  it('dit qui sort du départage, et qui reste ou gagne', () => {
    assert.equal(sortieDuDepartage('Chloé'), 'Chloé sort du départage.');
    assert.equal(sortieDuDepartage('Emma'), 'Emma sort du départage.');
    assert.equal(
      suiteDuDepartage(['Bruno', 'David']),
      'Le départage continue entre Bruno et David.',
    );
    assert.equal(suiteDuDepartage(['Bruno']), 'Bruno gagne le départage.');
  });
});

describe('libellés de la fin', () => {
  it('annonce le gagnant, en accordant le verbe', () => {
    assert.equal(titreFin(['Chloé'], 3), 'Chloé gagne la partie');
    assert.equal(titreFin(['Bruno', 'Chloé'], 3), 'Bruno et Chloé gagnent la partie');
  });

  it('annonce une égalité parfaite quand tout le monde a les mêmes points', () => {
    assert.equal(titreFin(['Alice', 'Bruno', 'Chloé'], 3), 'Égalité parfaite');
  });

  it('rappelle le nombre de manches jouées', () => {
    assert.equal(bilanFin(3), '3 manches jouées, autant d’explosions.');
    assert.equal(bilanFin(10), '10 manches jouées, autant d’explosions.');
  });

  it('compte les manches de départage jouées', () => {
    assert.equal(
      bilanFin(3, 1),
      '3 manches jouées, autant d’explosions, et 1 manche de départage.',
    );
    assert.equal(
      bilanFin(5, 2),
      '5 manches jouées, autant d’explosions, et 2 manches de départage.',
    );
    assert.equal(bilanFin(5, 0), '5 manches jouées, autant d’explosions.');
  });

  it('compte les explosions de chacun', () => {
    assert.equal(libelleExplosions(0), 'aucune explosion');
    assert.equal(libelleExplosions(1), '1 explosion');
    assert.equal(libelleExplosions(4), '4 explosions');
  });
});
