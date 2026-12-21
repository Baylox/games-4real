import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM, MANCHES_POSSIBLES } from '../domaine/configuration';
import { DUREES_DE_MECHE } from '../domaine/meche';
import { CHANCE_DE_DEMI_TOUR } from '../domaine/passage';
import {
  POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE,
  POINTS_PAR_EXPLOSION_EVITEE,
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

describe('règles de La bombe', () => {
  const regles = reglesDuJeu();
  const texte = regles.join(' ');

  it('affiche exactement ces règles', () => {
    assert.deepEqual(regles, [
      'Le téléphone affiche un thème, par exemple «\u00a0Un animal de la ferme\u00a0». Celui qui le tient dit à voix haute un mot qui convient, touche «\u00a0Passé\u00a0!\u00a0» et donne le téléphone à son voisin.',
      'Un mot déjà dit dans la manche ne compte pas. C’est la table qui juge si un mot convient\u00a0: si elle refuse ton mot, garde le téléphone et trouve-en un autre.',
      'Le thème est tiré au sort dans les familles cochées, et ne revient pas tant qu’il en reste d’autres. La famille «\u00a0Pour les petits\u00a0» réunit des thèmes simples, dès 5 ans.',
      'La mèche brûle un temps secret, entre 20 et 60 secondes, ou entre 10 et 30 secondes si l’on a choisi la mèche courte. Pas de compte à rebours\u00a0: rien à l’écran ne dit quand elle va sauter.',
      'Le tic-tac bat toujours au même rythme, du début à la fin de la mèche\u00a0: lui non plus ne dit rien du temps qui reste.',
      'Si l’écran de la partie est quitté pendant que la mèche brûle (téléphone verrouillé, appel, retour arrière…), ou si l’on touche «\u00a0Abandonner la partie\u00a0», la mèche se met en pause. Au retour, ou si l’on continue la partie, elle repart avec le temps qui lui restait, toujours secret.',
      'Quand la bombe explose, celui qui tient le téléphone perd la manche\u00a0: tous les autres marquent 1 point.',
      'Le perdant commence la manche suivante.',
      'Avec l’option «\u00a0Dernière manche explosive\u00a0», la dernière manche rapporte 2 points à chaque joueur épargné au lieu de 1.',
      'Avec l’option «\u00a0Demi-tour\u00a0», à chaque «\u00a0Passé\u00a0!\u00a0» le téléphone peut, une fois sur cinq, inverser le sens du passage\u00a0: l’écran annonce «\u00a0Demi-tour\u00a0!\u00a0» et dit à qui rendre le téléphone. Le sens reste inversé jusqu’au prochain demi-tour, et chaque manche repart dans le sens de la tablée.',
      'Une partie se joue de 3 à 12 joueurs, dans l’ordre de la tablée, en 3, 5 ou 10 manches.',
      'À la fin, celui qui a le plus de points gagne, et les points rejoignent le classement de la soirée.',
      'En cas d’égalité en tête, une manche de départage se joue entre les ex æquo seuls\u00a0: celui qui tient le téléphone quand la bombe explose sort du départage, et l’on recommence jusqu’à ce qu’il n’en reste qu’un. Il gagne la partie\u00a0; le départage ne rapporte aucun point. Si tout le monde est à égalité, pas de départage\u00a0: c’est une égalité parfaite.',
    ]);
  });

  it('annonce la durée des deux mèches que le jeu tire vraiment', () => {
    const { normale, courte } = DUREES_DE_MECHE;
    assert.ok(
      texte.includes(`entre ${normale.minimum / 1000} et ${normale.maximum / 1000} secondes`),
    );
    assert.ok(
      texte.includes(`entre ${courte.minimum / 1000} et ${courte.maximum / 1000} secondes`),
    );
    assert.ok(texte.includes('la mèche courte'));
  });

  it('annonce les points que le jeu donne vraiment', () => {
    assert.equal(POINTS_PAR_EXPLOSION_EVITEE, 1);
    assert.ok(texte.includes('tous les autres marquent 1 point'));
  });

  it('annonce les points de la dernière manche explosive que le jeu donne vraiment', () => {
    assert.equal(POINTS_DE_LA_DERNIERE_MANCHE_EXPLOSIVE, 2);
    assert.ok(texte.includes('«\u00a0Dernière manche explosive\u00a0»'));
    assert.ok(
      texte.includes('la dernière manche rapporte 2 points à chaque joueur épargné au lieu de 1'),
    );
  });

  it('explique « Dernière manche explosive » sous sa case, comme dans les règles', () => {
    const aide = aideDerniereMancheExplosive();
    assert.equal(
      aide,
      'La dernière manche rapporte 2 points à chaque joueur épargné au lieu de 1.',
    );
    assert.ok(texte.toLocaleLowerCase('fr').includes(aide.toLocaleLowerCase('fr')));
  });

  it('annonce la dernière manche explosive au passage du téléphone', () => {
    assert.equal(
      annonceDerniereMancheExplosive(),
      'Dernière manche\u00a0: 2 points pour chaque épargné',
    );
  });

  it('annonce la chance de demi-tour que le jeu tire vraiment', () => {
    assert.equal(CHANCE_DE_DEMI_TOUR, 1 / 5);
    assert.ok(texte.includes('«\u00a0Demi-tour\u00a0»'));
    assert.ok(texte.includes('une fois sur cinq, inverser le sens du passage'));
    assert.ok(texte.includes('chaque manche repart dans le sens de la tablée'));
  });

  it('explique « Demi-tour » sous sa case, comme dans les règles', () => {
    const aide = aideDemiTour();
    assert.equal(
      aide,
      'À chaque «\u00a0Passé\u00a0!\u00a0» le téléphone peut, une fois sur cinq, inverser le sens du passage.',
    );
    assert.ok(texte.toLocaleLowerCase('fr').includes(aide.slice(0, -1).toLocaleLowerCase('fr')));
  });

  it('annonce le demi-tour à l’écran de la mèche', () => {
    assert.equal(annonceDemiTour(), 'Demi-tour\u00a0!');
  });

  it('annonce le nombre de joueurs et de manches que le jeu accepte vraiment', () => {
    assert.ok(texte.includes(`de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs`));
    assert.deepEqual([...MANCHES_POSSIBLES], [3, 5, 10]);
    assert.ok(texte.includes('en 3, 5 ou 10 manches'));
  });

  it('dit qui perd la manche, qui commence la suivante et qui juge les mots', () => {
    assert.ok(texte.includes('celui qui tient le téléphone perd la manche'));
    assert.ok(texte.includes('Le perdant commence la manche suivante'));
    assert.ok(texte.includes('C’est la table qui juge'));
    assert.ok(texte.includes('Un mot déjà dit dans la manche ne compte pas'));
  });

  it('dit que le joueur dont le mot est refusé garde le téléphone', () => {
    assert.ok(texte.includes('si elle refuse ton mot, garde le téléphone et trouve-en un autre'));
  });

  it('dit que la mèche se met en pause quand l’écran est quitté, et reprend sans trahir le temps restant', () => {
    assert.ok(texte.includes('la mèche se met en pause'));
    assert.ok(texte.includes('elle repart avec le temps qui lui restait, toujours secret'));
  });

  it('dit que la confirmation d’abandon met aussi la mèche en pause', () => {
    assert.ok(
      texte.includes(
        'ou si l’on touche «\u00a0Abandonner la partie\u00a0», la mèche se met en pause',
      ),
    );
    assert.ok(texte.includes('ou si l’on continue la partie, elle repart'));
  });

  it('dit comment se départagent les ex æquo, sans changer les points', () => {
    assert.ok(texte.includes('une manche de départage se joue entre les ex æquo seuls'));
    assert.ok(texte.includes('sort du départage'));
    assert.ok(texte.includes('jusqu’à ce qu’il n’en reste qu’un'));
    assert.ok(texte.includes('le départage ne rapporte aucun point'));
    assert.ok(texte.includes('Si tout le monde est à égalité, pas de départage'));
  });

  it('dit que les thèmes viennent des familles cochées, et parle de la famille pour les petits', () => {
    const regle = regles.find((candidate) => candidate.includes('familles cochées'));
    assert.ok(regle !== undefined);
    assert.ok(regle.includes('ne revient pas tant qu’il en reste d’autres'));
    assert.ok(regle.includes('«\u00a0Pour les petits\u00a0»'));
  });

  it('prévient qu’aucun compte à rebours n’est affiché', () => {
    assert.ok(texte.includes('Pas de compte à rebours'));
  });

  it('précise que le tic-tac ne dit rien du temps restant', () => {
    const regle = regles.find((candidate) => candidate.includes('tic-tac'));
    assert.ok(regle !== undefined);
    assert.ok(regle.includes('toujours au même rythme'));
    assert.ok(regle.includes('ne dit rien du temps qui reste'));
  });

  it('parle du tic-tac juste après la mèche et son temps secret', () => {
    const meche = regles.findIndex((candidate) => candidate.includes('temps secret'));
    const ticTac = regles.findIndex((candidate) => candidate.includes('tic-tac'));
    assert.equal(ticTac, meche + 1);
  });

  it('respecte la typographie française', () => {
    for (const regle of regles) {
      assert.doesNotMatch(regle, /['"]/, regle);
      assert.doesNotMatch(regle, /[^\u00a0][:?!]/, regle);
    }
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
    assert.equal(
      resumeFamilles(['À table', 'Voyages', 'Pour les petits'], 3),
      'Toutes les familles',
    );
    assert.equal(resumeFamilles(['À table', 'Pour les petits'], 8), '2 familles');
    assert.equal(resumeFamilles(['Pour les petits'], 8), 'Pour les petits');
    assert.equal(resumeFamilles([], 8), 'Aucune famille');
  });

  it('décrit les sons du jeu', () => {
    assert.equal(
      descriptionSons(),
      'Un tic-tac pendant que la mèche brûle, et un «\u00a0boum\u00a0» quand la bombe explose.',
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
      'Bruno, quand tout le monde est prêt, allume la mèche\u00a0: le thème apparaît et c’est à toi de jouer.',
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
    assert.equal(tourDe('Marie-Christine'), 'À toi, Marie-Christine\u00a0!');
    assert.equal(annonceSuivant('Chloé'), 'Puis passe le téléphone à Chloé.');
  });
});

describe('libellés de l’explosion', () => {
  it('annonce l’explosion d’un mot', () => {
    assert.equal(titreExplosion(), 'Boum\u00a0!');
  });

  it('dit dans quelles mains la bombe a explosé, avec l’élision devant une voyelle', () => {
    assert.equal(texteExplosion('Bruno'), 'La bombe a explosé dans les mains de Bruno.');
    assert.equal(texteExplosion('Emma'), 'La bombe a explosé dans les mains d’Emma.');
    assert.equal(texteExplosion('Hugo'), 'La bombe a explosé dans les mains d’Hugo.');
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
      'Bruno, Chloé et David sont ex æquo en tête\u00a0: place au départage\u00a0!',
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
