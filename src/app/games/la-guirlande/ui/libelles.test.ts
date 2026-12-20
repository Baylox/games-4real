import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  TOURS_PAR_DEFAUT,
  TOURS_POSSIBLES,
} from '../domaine/configuration';
import { papilloteDe } from '../domaine/couleurs';
import { POINTS_DU_DERNIER_EN_LICE, POINTS_PAR_PAPILLOTE_JUSTE } from '../domaine/points';
import type { CodeErreur } from '../domaine/types';
import {
  bilanFin,
  consigneApresErreur,
  consigneBilan,
  consigneJeu,
  consignePassage,
  descriptionARebours,
  descriptionDeuxPapillotes,
  descriptionTours,
  descriptionSons,
  descriptionVibrations,
  exempleDeManche,
  libelleDerniersEnLice,
  libelleJustes,
  libelleManche,
  libellePapilloteAttendue,
  libellePapilloteTouchee,
  libelleSuiteBilan,
  libelleSuiteErreur,
  libelleTours,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
  texteBilan,
  texteErreur,
  titreBilan,
  titreErreur,
  titreFin,
  titrePassage,
  tourDe,
} from './libelles';

const NBSP = ' ';

describe('règles de La guirlande', () => {
  const regles = reglesDuJeu();
  const texte = regles.join(' ');

  it('affiche exactement ces règles, celles de l’issue', () => {
    assert.deepEqual(regles, [
      `Chacun rejoue de mémoire la guirlande de papillotes, puis en ajoute une${NBSP}; qui se trompe est éliminé.`,
      `De 2 à 12 joueurs présents (les joueurs en pause ne jouent pas), dans l’ordre de la tablée. 1 ou 2 tours de table (1 par défaut)${NBSP}: autant de manches que de joueurs, ou deux fois plus.`,
      `Chaque manche commence par une guirlande vide${NBSP}; le premier joueur ajoute simplement une papillote. Le joueur qui ouvre la manche change à chaque manche, en suivant la tablée${NBSP}: chacun ouvre une manche par tour de table.`,
      `À son tour, le joueur rejoue toute la guirlande dans l’ordre, puis ajoute une papillote au bout. L’écran ne montre jamais la guirlande à rejouer${NBSP}: chaque papillote touchée s’illumine en grand, c’est ainsi que la table la mémorise.`,
      `Une papillote fausse élimine le joueur pour la manche${NBSP}; le téléphone montre alors la papillote qu’il fallait toucher et celle qui a été touchée, jamais toute la guirlande. Les autres continuent avec la même guirlande.`,
      `Quand il ne reste qu’un joueur, la manche s’arrête${NBSP}: il marque 3 points de plus. 1 point par papillote rejouée juste, pour tout le monde.`,
      `Les points vont au classement de la soirée${NBSP}; en fin de partie, le téléphone montre les points de chacun et le classement.`,
      `Les six papillotes se reconnaissent aussi sans leur couleur, à leur symbole et à leur nom${NBSP}: cœur rouge, sapin vert, étoile or, flocon bleu, lune violette, cloche orange.`,
      `Pour corser le jeu, l’option «${NBSP}Deux papillotes à la fois${NBSP}»${NBSP}: chacun rejoue la guirlande puis en accroche deux au bout au lieu d’une, le premier joueur de la manche aussi. Le téléphone passe après la deuxième papillote${NBSP}; les points ne changent pas.`,
      `Autre option, «${NBSP}À rebours${NBSP}»${NBSP}: chacun rejoue la guirlande de la dernière papillote à la première, puis en ajoute une au bout comme d’habitude. Avec «${NBSP}Deux papillotes à la fois${NBSP}», les deux dernières accrochées se rejouent donc en premier, la dernière d’abord. Les points ne changent pas.`,
    ]);
  });

  it('annonce le nombre de joueurs, de manches et les points que le jeu donne vraiment', () => {
    assert.equal(JOUEURS_MINIMUM, 2);
    assert.equal(JOUEURS_MAXIMUM, 12);
    assert.deepEqual(TOURS_POSSIBLES, [1, 2]);
    assert.equal(TOURS_PAR_DEFAUT, 1);
    assert.equal(POINTS_PAR_PAPILLOTE_JUSTE, 1);
    assert.equal(POINTS_DU_DERNIER_EN_LICE, 3);
    assert.ok(texte.includes('De 2 à 12 joueurs'));
    assert.ok(texte.includes('1 ou 2 tours de table (1 par défaut)'));
    assert.ok(texte.includes('il marque 3 points de plus'));
    assert.ok(texte.includes('1 point par papillote rejouée juste'));
  });

  it('respecte la typographie française : apostrophe courbe, espace insécable avant « : » et « ; »', () => {
    const exemple = exempleDeManche();
    for (const regle of [
      ...regles,
      ...exemple.etapes,
      exemple.deuxPapillotes,
      exemple.aRebours,
      descriptionDeuxPapillotes(),
      descriptionARebours(),
    ]) {
      assert.ok(!regle.includes("'"), regle);
      assert.ok(!/ [:;!?]/.test(regle), regle);
    }
  });
});

describe('exemple de manche', () => {
  it('raconte la manche de l’issue, pas à pas', () => {
    assert.deepEqual(exempleDeManche(), {
      intro: 'Alice, Bruno et Chloé jouent.',
      etapes: [
        `Alice touche une papillote parmi les six couleurs${NBSP}: rouge. La guirlande, c’est «${NBSP}rouge${NBSP}».`,
        `Bruno reçoit le téléphone, l’écran ne montre rien de la guirlande. Il touche «${NBSP}rouge${NBSP}»${NBSP}: juste. Il ajoute «${NBSP}vert${NBSP}».`,
        `Chloé touche «${NBSP}rouge, vert${NBSP}»${NBSP}: juste. Elle ajoute «${NBSP}or${NBSP}».`,
        `Alice touche «${NBSP}rouge, or${NBSP}»${NBSP}: erreur. Le téléphone le dit tout de suite et Alice est éliminée de la manche.`,
        `On continue jusqu’à ce qu’il ne reste qu’un joueur. Chaque papillote rejouée juste rapporte 1 point${NBSP}; le dernier en lice marque 3 points de plus.`,
      ],
      deuxPapillotes: `Avec «${NBSP}Deux papillotes à la fois${NBSP}», Alice ouvre et accroche «${NBSP}rouge, vert${NBSP}». Bruno rejoue «${NBSP}rouge, vert${NBSP}», juste, puis accroche «${NBSP}or, bleu${NBSP}». Chloé doit rejouer «${NBSP}rouge, vert, or, bleu${NBSP}», puis en accroche deux.`,
      aRebours: `Avec «${NBSP}À rebours${NBSP}», la guirlande est «${NBSP}rouge, vert, bleu${NBSP}». Chloé touche «${NBSP}bleu, vert, rouge${NBSP}», juste, puis ajoute «${NBSP}or${NBSP}». Alice doit alors toucher «${NBSP}or, bleu, vert, rouge${NBSP}», puis en ajoute une.`,
    });
  });
});

describe('configuration', () => {
  it('dit combien de joueurs il faut', () => {
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 2 joueurs pour jouer à La guirlande. Ajoute ceux qui manquent.',
    );
  });

  it('a un message pour chaque refus de la configuration', () => {
    const codes: CodeErreur[] = [
      'PAS_ASSEZ_DE_JOUEURS',
      'TROP_DE_JOUEURS',
      'PRENOM_VIDE',
      'PRENOM_EN_DOUBLE',
      'NOMBRE_DE_TOURS_INVALIDE',
    ];
    for (const code of codes) {
      assert.ok(messageConfiguration(code).length > 0, code);
    }
    assert.equal(
      messageConfiguration('NOMBRE_DE_TOURS_INVALIDE'),
      'Choisis 1 ou 2 tours de table.',
    );
  });

  it('nomme les tours de table et dit combien de manches ils font', () => {
    assert.equal(libelleTours(1), '1 tour');
    assert.equal(libelleTours(2), '2 tours');
    assert.equal(descriptionTours(1, 4), `4 manches${NBSP}: chacun ouvre une manche.`);
    assert.equal(descriptionTours(2, 4), `8 manches${NBSP}: chacun ouvre deux manches.`);
    assert.equal(descriptionTours(1, 2), `2 manches${NBSP}: chacun ouvre une manche.`);
  });

  it('décrit l’option « Deux papillotes à la fois »', () => {
    assert.equal(
      descriptionDeuxPapillotes(),
      'Chacun rejoue la guirlande puis en accroche deux au bout au lieu d’une. Les points ne changent pas.',
    );
  });

  it('décrit l’option « À rebours »', () => {
    assert.equal(
      descriptionARebours(),
      'Chacun rejoue la guirlande de la dernière papillote à la première, puis en ajoute au bout comme d’habitude. Les points ne changent pas.',
    );
  });

  it('décrit les sons et les vibrations du jeu', () => {
    assert.equal(
      descriptionSons(),
      'Chaque papillote a sa note, une papillote fausse sonne autrement, et une fanfare salue la fin de la partie.',
    );
    assert.equal(descriptionVibrations(), 'Le téléphone vibre quand une papillote est fausse.');
  });
});

describe('écrans de la partie', () => {
  it('fait passer le téléphone, et dit ce qui attend le joueur', () => {
    assert.equal(titrePassage('Bruno'), 'Passe le téléphone à Bruno');
    assert.equal(libelleManche(2, 3), 'Manche 2 sur 3');
    assert.equal(
      consignePassage('Alice', 0),
      `Alice, tu ouvres la manche${NBSP}: touche «${NBSP}C’est moi${NBSP}», puis accroche la première papillote.`,
    );
    assert.equal(
      consignePassage('Bruno', 1),
      `Bruno, touche «${NBSP}C’est moi${NBSP}» quand tu tiens le téléphone${NBSP}: rejoue la papillote de la guirlande, puis ajoutes-en une.`,
    );
    assert.equal(
      consignePassage('Chloé', 4),
      `Chloé, touche «${NBSP}C’est moi${NBSP}» quand tu tiens le téléphone${NBSP}: rejoue les 4 papillotes de la guirlande, puis ajoutes-en une.`,
    );
  });

  it('avec « Deux papillotes à la fois », annonce les deux papillotes à accrocher', () => {
    assert.equal(
      consignePassage('Alice', 0, 2),
      `Alice, tu ouvres la manche${NBSP}: touche «${NBSP}C’est moi${NBSP}», puis accroche les deux premières papillotes.`,
    );
    assert.equal(
      consignePassage('Bruno', 2, 2),
      `Bruno, touche «${NBSP}C’est moi${NBSP}» quand tu tiens le téléphone${NBSP}: rejoue les 2 papillotes de la guirlande, puis ajoutes-en deux.`,
    );
    assert.equal(consignePassage('Bruno', 1, 1), consignePassage('Bruno', 1));
  });

  it('avec « Deux papillotes à la fois », dit combien il reste de papillotes à accrocher', () => {
    assert.equal(consigneJeu(0, 0, 0, 2), 'Touche deux papillotes pour commencer la guirlande.');
    assert.equal(consigneJeu(0, 0, 1, 2), 'Ajoute encore une papillote.');
    assert.equal(consigneJeu(1, 4, 0, 2), 'Rejoue la guirlande de mémoire, papillote 2 sur 4.');
    assert.equal(
      consigneJeu(4, 4, 0, 2),
      `Bravo${NBSP}! Ajoute deux papillotes au bout de la guirlande.`,
    );
    assert.equal(consigneJeu(4, 4, 1, 2), 'Ajoute encore une papillote.');
    assert.equal(consigneJeu(3, 3, 0, 1), consigneJeu(3, 3));
  });

  it('guide le joueur pendant son tour sans jamais montrer la guirlande', () => {
    assert.equal(tourDe('Alice'), `À toi, Alice${NBSP}!`);
    assert.equal(consigneJeu(0, 0), 'Touche une papillote pour commencer la guirlande.');
    assert.equal(consigneJeu(0, 3), 'Rejoue la guirlande de mémoire, papillote 1 sur 3.');
    assert.equal(consigneJeu(2, 3), 'Rejoue la guirlande de mémoire, papillote 3 sur 3.');
    assert.equal(consigneJeu(3, 3), `Bravo${NBSP}! Ajoute une papillote au bout de la guirlande.`);
  });

  it('avec « À rebours », le rappelle au passage du téléphone et pendant le tour', () => {
    assert.equal(
      consignePassage('Chloé', 3, 1, true),
      `Chloé, touche «${NBSP}C’est moi${NBSP}» quand tu tiens le téléphone${NBSP}: rejoue les 3 papillotes de la guirlande à rebours, de la dernière à la première, puis ajoutes-en une.`,
    );
    assert.equal(
      consignePassage('Bruno', 2, 2, true),
      `Bruno, touche «${NBSP}C’est moi${NBSP}» quand tu tiens le téléphone${NBSP}: rejoue les 2 papillotes de la guirlande à rebours, de la dernière à la première, puis ajoutes-en deux.`,
    );
    assert.equal(consignePassage('Alice', 0, 1, true), consignePassage('Alice', 0));
    assert.equal(consignePassage('Bruno', 1, 1, true), consignePassage('Bruno', 1));
    assert.equal(consignePassage('Chloé', 3, 1, false), consignePassage('Chloé', 3));

    assert.equal(
      consigneJeu(0, 3, 0, 1, true),
      'Rejoue la guirlande à rebours, de la dernière à la première, papillote 1 sur 3.',
    );
    assert.equal(consigneJeu(1, 1, 0, 1, true), consigneJeu(1, 1));
    assert.equal(consigneJeu(0, 1, 0, 1, true), consigneJeu(0, 1));
    assert.equal(consigneJeu(3, 3, 0, 2, true), consigneJeu(3, 3, 0, 2));
    assert.equal(consigneJeu(0, 3, 0, 1, false), consigneJeu(0, 3));
  });

  it('avec « À rebours », compte la papillote manquée en partant de la fin', () => {
    assert.equal(
      texteErreur('Chloé', papilloteDe('rouge'), papilloteDe('vert'), 0, true),
      'En partant de la fin, la 1re papillote était verte, pas rouge. Chloé quitte la manche.',
    );
    assert.equal(
      texteErreur('Alice', papilloteDe('or'), papilloteDe('vert'), 1, false),
      texteErreur('Alice', papilloteDe('or'), papilloteDe('vert'), 1),
    );
  });

  it('annonce l’erreur, la bonne papillote et la suite', () => {
    assert.equal(titreErreur('Alice'), `Raté, Alice${NBSP}!`);
    assert.equal(
      texteErreur('Alice', papilloteDe('or'), papilloteDe('vert'), 1),
      'La 2e papillote était verte, pas or. Alice quitte la manche.',
    );
    assert.equal(
      texteErreur('Bruno', papilloteDe('bleu'), papilloteDe('rouge'), 0),
      'La 1re papillote était rouge, pas bleue. Bruno quitte la manche.',
    );
    assert.equal(libellePapilloteAttendue(), 'Il fallait toucher');
    assert.equal(libellePapilloteTouchee(), 'Touchée par erreur');
    assert.equal(consigneApresErreur('Bruno'), 'Bruno reprend la même guirlande.');
    assert.equal(consigneApresErreur(null), 'Plus qu’une personne en lice.');
    assert.equal(libelleSuiteErreur(false), 'Joueur suivant');
    assert.equal(libelleSuiteErreur(true), 'Fin de la manche');
  });

  it('fait le bilan de la manche', () => {
    assert.equal(titreBilan('Bruno'), 'Bruno remporte la manche');
    assert.equal(titreBilan('Chloé'), 'Chloé remporte la manche');
    assert.equal(texteBilan(1), 'La guirlande comptait 1 papillote.');
    assert.equal(texteBilan(4), 'La guirlande comptait 4 papillotes.');
    assert.equal(libelleJustes(0), 'aucune papillote juste');
    assert.equal(libelleJustes(1), '1 papillote juste');
    assert.equal(libelleJustes(4), '4 papillotes justes');
    assert.equal(consigneBilan('Bruno', false), 'Bruno ouvre la manche suivante.');
    assert.equal(consigneBilan('Bruno', true), 'C’était la dernière manche.');
    assert.equal(libelleSuiteBilan(false), 'Manche suivante');
    assert.equal(libelleSuiteBilan(true), 'Voir les résultats');
  });

  it('donne le gagnant et le bilan de la partie', () => {
    assert.equal(titreFin(['Bruno'], 3), 'Bruno gagne la partie');
    assert.equal(titreFin(['Alice', 'Bruno'], 3), 'Alice et Bruno gagnent la partie');
    assert.equal(titreFin(['Alice', 'Bruno'], 2), 'Égalité parfaite');
    assert.equal(bilanFin(3), '3 manches jouées.');
    assert.equal(libelleDerniersEnLice(0), 'aucune manche remportée');
    assert.equal(libelleDerniersEnLice(1), '1 manche remportée');
    assert.equal(libelleDerniersEnLice(2), '2 manches remportées');
  });
});
