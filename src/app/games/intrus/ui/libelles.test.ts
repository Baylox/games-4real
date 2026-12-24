import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { construirePartie } from '../domaine/aides-test';
import { CONTRAINTES } from '../domaine/contraintes';
import { resoudreDevinette } from '../domaine/devinette';
import { eliminerJoueur } from '../domaine/elimination';
import type { ResultatJoueur } from '../session/lecture';
import {
  libelleLancerLeChrono,
  annonceDindon,
  annonceInseparables,
  annonceIntrus,
  annoncesDeFin,
  annonceSansMot,
  consigneAffichage,
  descriptionContrainteDuTour,
  descriptionMinuteurDeDiscussion,
  descriptionRoleEnOption,
  descriptionSons,
  enjeuDevinette,
  explicationIndisponible,
  libelleDureeMinuteur,
  libelleTempsRestant,
  messageFinDeDiscussion,
  libelleModeAffichage,
  libelleNombreIntrus,
  messageConfiguration,
  mentionInseparable,
  rappelDeLaPartie,
  regleDuMotJuste,
  exempleDePartie,
  reglesDuJeu,
  descriptionIntrusLeSait,
  mentionIntrus,
  resumeCategories,
  resumeModeAffichage,
  resumeRoles,
  resumeVariantes,
  texteContrainte,
  libelleRole,
  libelleRoleRevele,
  libelleSuite,
  texteRevelation,
  titreRevelation,
  titreVictoire,
  annonceDepouillement,
  chapeauPassageVote,
  descriptionVoteSecret,
  libelleVoix,
  libelleVoteContre,
  titreBulletin,
  consigneParole,
  descriptionIndicesChronometres,
  libellePasserLaParole,
  libelleTempsDeParole,
  annonceEnqueteur,
  conditionEnqueteur,
  libelleEnqueterSur,
  mentionEnqueteur,
  texteEnquete,
} from './libelles';

const joueurs: ResultatJoueur[] = [
  {
    id: 0,
    prenom: 'Alice',
    role: 'civil',
    elimine: false,
    inseparable: false,
    enqueteur: false,
    points: 0,
  },
  {
    id: 1,
    prenom: 'Bruno',
    role: 'sans-mot',
    elimine: true,
    inseparable: false,
    enqueteur: false,
    points: 8,
  },
];

const DERNIERE_CHANCE = 'Un intrus éliminé a un seul essai pour dire le mot des civils et gagner.';

const DERNIERE_CHANCE_AVEC_SANS_MOT =
  'Un intrus éliminé a un seul essai pour dire le mot des civils et gagner. Le joueur sans mot aussi.';

describe('libellés de L’intrus', () => {
  it('annonce le camp gagnant en accordant le nombre d’intrus', () => {
    assert.equal(
      titreVictoire({ vainqueur: 'civils', nombreIntrus: 1, joueurs }),
      'Les civils gagnent',
    );
    assert.equal(
      titreVictoire({ vainqueur: 'intrus', nombreIntrus: 1, joueurs }),
      'L’intrus gagne',
    );
    assert.equal(
      titreVictoire({ vainqueur: 'intrus', nombreIntrus: 2, joueurs }),
      'Les intrus gagnent',
    );
    assert.equal(
      titreVictoire({ vainqueur: 'sans-mot', nombreIntrus: 1, joueurs }),
      'Bruno gagne la partie',
    );
  });

  it('nomme les rôles', () => {
    assert.deepEqual((['civil', 'intrus', 'sans-mot'] as const).map(libelleRole), [
      'Civil',
      'Intrus',
      'Sans mot',
    ]);
  });

  it('dit en fin de partie qui était l’intrus, en accordant au nombre', () => {
    assert.equal(annonceIntrus(['Camille']), 'L’intrus était Camille');
    assert.equal(annonceIntrus(['Camille', 'Léa']), 'Les intrus étaient Camille et Léa');
  });

  it('nomme le joueur sans mot, et dit comment il a gagné seul', () => {
    assert.equal(annonceSansMot('Joris', null), 'Le joueur sans mot était Joris');
    assert.equal(
      annonceSansMot('Joris', 'devinette'),
      'Le joueur sans mot était Joris, qui a deviné le mot des civils',
    );
    assert.equal(
      annonceSansMot('Joris', 'jusqu-au-bout'),
      'Le joueur sans mot était Joris, qui a tenu jusqu’au bout',
    );
  });

  it('révèle le rôle sans genrer le joueur', () => {
    assert.equal(titreRevelation('Alice', 'civil'), 'Alice avait le mot des civils');
    assert.equal(titreRevelation('Alice', 'intrus'), 'Alice avait le mot de l’intrus');
    assert.equal(titreRevelation('Alice', 'sans-mot'), 'Alice n’avait pas de mot');
  });

  it('annonce d’abord les intrus, sauf quand le joueur sans mot gagne', () => {
    const camille = { prenom: 'Camille' };
    const lea = { prenom: 'Léa' };
    const joris = { prenom: 'Joris', elimine: true };
    assert.deepEqual(annoncesDeFin({ vainqueur: 'civils', intrus: [camille], sansMot: null }), [
      { role: 'intrus', joueurs: [camille], texte: 'L’intrus était Camille' },
    ]);
    assert.deepEqual(
      annoncesDeFin({ vainqueur: 'intrus', intrus: [camille, lea], sansMot: joris }).map(
        (annonce) => annonce.texte,
      ),
      ['Les intrus étaient Camille et Léa', 'Le joueur sans mot était Joris'],
    );
    assert.deepEqual(annoncesDeFin({ vainqueur: 'sans-mot', intrus: [camille], sansMot: joris }), [
      {
        role: 'sans-mot',
        joueurs: [joris],
        texte: 'Le joueur sans mot était Joris, qui a deviné le mot des civils',
      },
      { role: 'intrus', joueurs: [camille], texte: 'L’intrus était Camille' },
    ]);
  });

  it('dit que le joueur sans mot a tenu jusqu’au bout quand il gagne seul sans avoir été éliminé', () => {
    const camille = { prenom: 'Camille' };
    const joris = { prenom: 'Joris', elimine: false };
    assert.deepEqual(
      annoncesDeFin({ vainqueur: 'sans-mot', intrus: [camille], sansMot: joris }).map(
        (annonce) => annonce.texte,
      ),
      ['Le joueur sans mot était Joris, qui a tenu jusqu’au bout', 'L’intrus était Camille'],
    );
    assert.deepEqual(
      annoncesDeFin({ vainqueur: 'intrus', intrus: [camille], sansMot: joris }).map(
        (annonce) => annonce.texte,
      ),
      ['L’intrus était Camille', 'Le joueur sans mot était Joris'],
    );
  });

  it('explique la suite de la révélation et nomme l’action suivante', () => {
    assert.match(texteRevelation('Alice', 'sans-mot', 'devinette'), /Alice/);
    assert.match(texteRevelation('Alice', 'civil', 'tour-suivant'), /continue/);
    assert.equal(
      texteRevelation('Alice', 'intrus', 'devinette'),
      'Dernière chance pour Alice : deviner le mot des civils.',
    );
    assert.equal(
      texteRevelation('Alice', 'civil', 'fin'),
      'Il ne reste plus assez de civils\u00a0: la partie est finie.',
    );
    assert.equal(libelleSuite('devinette'), 'Passer à la devinette');
    assert.equal(libelleSuite('fin'), 'Voir les résultats');
    assert.equal(libelleSuite('tour-suivant'), 'Commencer le tour suivant');
  });

  it('écrit le nombre d’intrus en chiffres, pour des choix côte à côte', () => {
    assert.equal(libelleNombreIntrus(1), '1 intrus');
    assert.equal(libelleNombreIntrus(2), '2 intrus');
  });

  it('explique pourquoi une option est indisponible', () => {
    assert.equal(explicationIndisponible(6), 'Possible à partir de 6 joueurs.');
    assert.equal(explicationIndisponible(7, 2), 'Possible à partir de 7 joueurs avec 2 intrus.');
    assert.equal(explicationIndisponible(null, 2), 'Impossible avec 2 intrus.');
  });

  it('donne sur le bouton d’appui la consigne du mode maintenir', () => {
    assert.equal(consigneAffichage('maintenir', false), 'Maintiens ici pour lire ton mot');
    assert.equal(consigneAffichage('maintenir', true), 'Relâche pour cacher ton mot');
  });

  it('donne sur le bouton d’appui la consigne du mode toucher', () => {
    assert.equal(consigneAffichage('toucher', false), 'Touche ici pour lire ton mot');
    assert.equal(consigneAffichage('toucher', true), 'Touche encore pour cacher ton mot');
  });

  it('nomme les deux modes d’affichage du mot', () => {
    assert.equal(libelleModeAffichage('maintenir'), 'Maintenir appuyé');
    assert.equal(libelleModeAffichage('toucher'), 'Toucher pour afficher, toucher pour cacher');
  });

  it('dit quoi faire quand la configuration est refusée', () => {
    assert.equal(messageConfiguration('AUCUNE_CATEGORIE'), 'Coche au moins une catégorie.');
    assert.ok(messageConfiguration('CIVILS_INSUFFISANTS').length > 0);
  });

  describe('dindon', () => {
    it('nomme le rôle du dindon', () => {
      assert.equal(libelleRole('dindon'), 'Dindon');
    });

    it('révèle le dindon éliminé et annonce qu’il gagne', () => {
      assert.equal(titreRevelation('Alice', 'dindon'), 'Alice était le dindon');
      assert.equal(
        texteRevelation('Alice', 'dindon', 'tour-suivant'),
        'Le dindon a réussi son coup : il gagne. La partie continue.',
      );
      assert.equal(
        texteRevelation('Alice', 'dindon', 'fin'),
        'Le dindon a réussi son coup : il gagne. Mais il ne reste plus assez de civils : la partie est finie.',
      );
    });

    it('dit en fin de partie qui était le dindon et s’il a réussi, sans genrer le joueur', () => {
      assert.equal(annonceDindon('Joris', true), 'Le dindon était Joris, qui s’est fait éliminer');
      assert.equal(
        annonceDindon('Joris', false),
        'Le dindon était Joris, qui ne s’est pas fait éliminer',
      );
    });

    it('annonce le dindon après les intrus et le joueur sans mot', () => {
      const camille = { prenom: 'Camille' };
      const joris = { prenom: 'Joris', elimine: true };
      const lea = { prenom: 'Léa', elimine: true };
      assert.deepEqual(
        annoncesDeFin({ vainqueur: 'civils', intrus: [camille], sansMot: null, dindon: lea }),
        [
          { role: 'intrus', joueurs: [camille], texte: 'L’intrus était Camille' },
          {
            role: 'dindon',
            joueurs: [lea],
            texte: 'Le dindon était Léa, qui s’est fait éliminer',
          },
        ],
      );
      assert.deepEqual(
        annoncesDeFin({
          vainqueur: 'sans-mot',
          intrus: [camille],
          sansMot: joris,
          dindon: { ...lea, elimine: false },
        }).map((annonce) => annonce.role),
        ['sans-mot', 'intrus', 'dindon'],
      );
      assert.deepEqual(
        annoncesDeFin({ vainqueur: 'intrus', intrus: [camille], sansMot: joris, dindon: null }).map(
          (annonce) => annonce.role,
        ),
        ['intrus', 'sans-mot'],
      );
    });

    it('explique pourquoi le dindon est indisponible, joueur sans mot compris', () => {
      assert.equal(
        explicationIndisponible(5, 1, false),
        'Possible à partir de 5 joueurs avec 1 intrus.',
      );
      assert.equal(
        explicationIndisponible(6, 1, true),
        'Possible à partir de 6 joueurs avec 1 intrus et un joueur sans mot.',
      );
    });
  });

  it('résume les rôles en jeu, le nombre d’intrus d’abord', () => {
    assert.equal(resumeRoles(1, false, false), '1 intrus');
    assert.equal(resumeRoles(2, true, false), '2 intrus · joueur sans mot');
    assert.equal(resumeRoles(1, false, true), '1 intrus · dindon');
    assert.equal(resumeRoles(2, true, true), '2 intrus · joueur sans mot · dindon');
  });

  it('résume les catégories cochées sans obliger à les compter', () => {
    assert.equal(resumeCategories(['Noël et fêtes', 'À table'], 2), 'Toutes les catégories');
    assert.equal(
      resumeCategories(['Noël et fêtes', 'À table', 'Star Wars'], 11),
      '3 catégories sur 11',
    );
  });

  it('nomme la catégorie quand il n’en reste qu’une de cochée', () => {
    assert.equal(resumeCategories(['Noël et fêtes'], 11), 'Noël et fêtes');
  });

  it('signale qu’aucune catégorie n’est cochée', () => {
    assert.equal(resumeCategories([], 11), 'Aucune catégorie');
  });

  it('résume le mode d’affichage du mot en deux ou trois mots', () => {
    assert.equal(resumeModeAffichage('maintenir'), 'Maintenir appuyé');
    assert.equal(resumeModeAffichage('toucher'), 'Toucher pour afficher');
  });

  it('décrit le joueur sans mot : ce qu’il reçoit, son camp et comment il gagne', () => {
    assert.equal(
      descriptionRoleEnOption('sans-mot'),
      'Il n’a pas de mot et doit bluffer. Il ne parle jamais en premier. Il joue avec les intrus\u00a0: s’il est encore en jeu quand ils gagnent, il gagne aussi. Éliminé, il a un seul essai pour dire le mot des civils\u00a0: s’il le trouve, il gagne seul. Il gagne seul aussi s’il tient jusqu’au bout, une fois tous les intrus éliminés.',
    );
  });

  it('décrit le dindon : ce qu’il sait et comment il gagne, sans promettre que la partie continue', () => {
    assert.equal(
      descriptionRoleEnOption('dindon'),
      'Il a le mot des civils et sait qu’il est le dindon. Il veut se faire éliminer. S’il y arrive, il gagne, quel que soit le camp vainqueur. Sinon, il perd, même si les civils gagnent.',
    );
  });

  it('rappelle le principe du jeu quand il n’y a qu’un intrus', () => {
    assert.deepEqual(rappelDeLaPartie({ nombreIntrus: 1, joueurSansMot: false, dindon: false }), [
      'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
      DERNIERE_CHANCE,
    ]);
  });

  it('accorde le rappel quand il y a plusieurs intrus', () => {
    assert.deepEqual(rappelDeLaPartie({ nombreIntrus: 2, joueurSansMot: false, dindon: false }), [
      'Tout le monde a le même mot, sauf les 2 intrus. Ils ne savent pas qu’ils le sont.',
      DERNIERE_CHANCE,
    ]);
  });

  it('ajoute au rappel une ligne par rôle en option, le joueur sans mot d’abord', () => {
    assert.deepEqual(rappelDeLaPartie({ nombreIntrus: 1, joueurSansMot: true, dindon: true }), [
      'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
      DERNIERE_CHANCE_AVEC_SANS_MOT,
      'Le joueur sans mot bluffe. Il joue avec les intrus, puis pour lui seul s’ils sont tous éliminés.',
      'Le dindon a le mot des civils. Il veut se faire éliminer.',
    ]);
  });

  it('ne rappelle pas un rôle absent de la partie', () => {
    assert.deepEqual(rappelDeLaPartie({ nombreIntrus: 1, joueurSansMot: false, dindon: true }), [
      'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
      DERNIERE_CHANCE,
      'Le dindon a le mot des civils. Il veut se faire éliminer.',
    ]);
  });

  it('tranche les cas limites de la devinette en une phrase', () => {
    assert.equal(
      regleDuMotJuste(),
      'Singulier ou pluriel, avec ou sans article, c’est juste\u00a0; un synonyme, non.',
    );
  });

  it('écrit des règles faciles à lire, le but en une phrase d’abord', () => {
    const regles = reglesDuJeu();
    assert.equal(
      regles.but,
      'Les civils ont tous le même mot et cherchent l’intrus, qui en a un autre et veut leur échapper.',
    );
    assert.deepEqual(fautesDeLectureFacile(regles), []);
  });

  it('tranche ce qui se discute à table, et montre un bon indice', () => {
    const regles = textesDesRegles(reglesDuJeu()).join('\n').replaceAll('\u00a0', ' ');
    for (const morceau of [
      'Le téléphone ne dit à personne son camp : l’intrus, c’est peut-être toi.',
      'Trop précis : « marée »',
      'Trop vague : « agréable »',
      'Bien choisi : « serviette »',
      'Un indice interdit ? La table le refuse, et tu en donnes un autre.',
      'Un joueur éliminé ne donne plus d’indice et ne vote plus.',
      'Il faut éliminer quelqu’un à chaque tour',
      'il ne dit pas son mot',
      'À 3 joueurs',
    ]) {
      assert.ok(regles.includes(morceau), morceau);
    }
  });

  it('raconte une partie facile à lire, et que le jeu fait finir pareil', () => {
    const { intro, etapes } = exempleDePartie();
    assert.deepEqual(
      fautesDeLectureFacile({
        but: 'Un exemple.',
        etapes: [],
        details: [{ titre: '', lignes: [intro, ...etapes] }],
      }),
      [],
    );
    // Alice 0, Bruno 1 (l'intrus), Chloé 2, David 3, Emma 4 : Emma sort, puis Bruno devine.
    const depart = construirePartie({ roles: ['civil', 'intrus', 'civil', 'civil', 'civil'] });
    const sansEmma = eliminerJoueur(depart, 4);
    assert.equal(sansEmma.statut, 'en-cours');
    const sansBruno = eliminerJoueur(sansEmma, 1);
    assert.equal(sansBruno.statut, 'attente-devinette');
    assert.equal(resoudreDevinette(sansBruno, true).vainqueur, 'intrus');
    assert.equal(resoudreDevinette(sansBruno, false).vainqueur, 'civils');
  });

  it('dit ce que la devinette fait gagner, selon le rôle de celui qui devine', () => {
    assert.equal(
      enjeuDevinette('Alice', 'sans-mot'),
      'Si c’est le bon mot, Alice gagne la partie.',
    );
    assert.equal(
      enjeuDevinette('Alice', 'intrus'),
      'Si c’est le bon mot, le camp des intrus gagne la partie.',
    );
  });
});

describe('contrainte du tour', () => {
  it('décrit la variante en une phrase, pour l’option et pour les règles', () => {
    assert.equal(
      descriptionContrainteDuTour(),
      'À chaque tour, le téléphone tire une contrainte. Tous les indices doivent la respecter\u00a0: un verbe, une couleur, un métier…',
    );
  });

  it('résume le volet des variantes', () => {
    assert.equal(resumeVariantes(false), 'Aucune');
    assert.equal(resumeVariantes(true), 'Contrainte du tour');
  });

  it('donne à chaque contrainte une consigne différente, adressée à toute la table', () => {
    const consignes = CONTRAINTES.map(texteContrainte);

    assert.equal(new Set(consignes).size, CONTRAINTES.length);
    for (const consigne of consignes) {
      assert.match(consigne, /^Votre indice .+\.$/);
    }
  });

  it('formule les contraintes en clair', () => {
    assert.equal(texteContrainte('verbe'), 'Votre indice doit être un verbe.');
    assert.equal(texteContrainte('court'), 'Votre indice fait cinq lettres au plus.');
    assert.equal(texteContrainte('sans-e'), 'Votre indice ne contient pas la lettre E.');
    assert.equal(texteContrainte('metier'), 'Votre indice doit être un métier.');
  });

  it('ne demande jamais d’épeler ni de compter des lettres', () => {
    for (const consigne of CONTRAINTES.map(texteContrainte)) {
      assert.doesNotMatch(consigne, /lettre|voyelle|consonne|commence|finit/);
    }
  });
});

describe('minuteur de discussion', () => {
  it('décrit la variante, pour l’option et pour les règles, en disant qu’elle ne bloque rien', () => {
    assert.equal(
      descriptionMinuteurDeDiscussion(),
      'Vous avez une, deux ou trois minutes pour discuter avant chaque vote. Le temps ne bloque rien\u00a0: vous pouvez voter avant la fin, et après.',
    );
  });

  it('décrit les sons du jeu, sans rien promettre qui trahirait un rôle', () => {
    assert.equal(
      descriptionSons(),
      'Un son court à chaque révélation, un bip quand le temps d’un indice chronométré est écoulé, et deux notes à la fin de la partie.',
    );
  });

  it('nomme chaque durée, et l’absence de minuteur', () => {
    assert.equal(libelleDureeMinuteur(null), 'Aucun');
    assert.equal(libelleDureeMinuteur(1), '1 min');
    assert.equal(libelleDureeMinuteur(2), '2 min');
    assert.equal(libelleDureeMinuteur(3), '3 min');
  });

  it('résume le volet des variantes avec le minuteur', () => {
    assert.equal(resumeVariantes(false, null), 'Aucune');
    assert.equal(resumeVariantes(false, 2), 'Minuteur de 2 min');
    assert.equal(resumeVariantes(true, 3), 'Contrainte du tour · minuteur de 3 min');
  });

  it('affiche le temps restant en minutes et secondes', () => {
    assert.equal(libelleTempsRestant(180), '3:00');
    assert.equal(libelleTempsRestant(125), '2:05');
    assert.equal(libelleTempsRestant(60), '1:00');
    assert.equal(libelleTempsRestant(59), '0:59');
    assert.equal(libelleTempsRestant(9), '0:09');
    assert.equal(libelleTempsRestant(0), '0:00');
  });

  it('invite à voter quand le temps est écoulé', () => {
    assert.equal(messageFinDeDiscussion(), 'Fin de la discussion, place au vote.');
  });

  it('ne dit rien du minuteur dans le rappel quand la variante n’est pas choisie', () => {
    assert.deepEqual(
      rappelDeLaPartie({
        nombreIntrus: 1,
        joueurSansMot: false,
        dindon: false,
        minuteurDiscussion: null,
      }),
      ['Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.', DERNIERE_CHANCE],
    );
  });

  it('rappelle la durée de la discussion en dernière ligne quand la variante est choisie', () => {
    assert.deepEqual(
      rappelDeLaPartie({
        nombreIntrus: 1,
        joueurSansMot: false,
        dindon: true,
        minuteurDiscussion: 1,
      }),
      [
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        DERNIERE_CHANCE,
        'Le dindon a le mot des civils. Il veut se faire éliminer.',
        'Avant chaque vote, vous avez 1 minute pour discuter.',
      ],
    );
    assert.equal(
      rappelDeLaPartie({
        nombreIntrus: 1,
        joueurSansMot: false,
        dindon: false,
        minuteurDiscussion: 3,
      }).at(-1),
      'Avant chaque vote, vous avez 3 minutes pour discuter.',
    );
  });
});

describe('L’intrus le sait', () => {
  it('décrit la variante : l’intrus lit son rôle et doit bluffer', () => {
    assert.equal(
      descriptionIntrusLeSait(),
      'Chaque intrus lit «\u00a0Tu es l’intrus\u00a0» sous son mot. S’il y en a deux, ils ne se connaissent pas. Chacun bluffe, et écoute les indices pour deviner le mot des civils.',
    );
  });

  it('écrit sous le mot de l’intrus qu’il est l’intrus', () => {
    assert.equal(mentionIntrus(), 'Tu es l’intrus\u00a0: bluffe pour ne pas te faire repérer.');
  });

  it('rappelle à la table que l’intrus sait qu’il l’est', () => {
    assert.deepEqual(
      rappelDeLaPartie({
        nombreIntrus: 1,
        joueurSansMot: false,
        dindon: false,
        intrusLeSait: true,
      }),
      ['Tout le monde a le même mot, sauf l’intrus. Il sait qu’il l’est.', DERNIERE_CHANCE],
    );
  });

  it('accorde le rappel quand plusieurs intrus savent qu’ils le sont', () => {
    assert.deepEqual(
      rappelDeLaPartie({ nombreIntrus: 2, joueurSansMot: true, dindon: false, intrusLeSait: true }),
      [
        'Tout le monde a le même mot, sauf les 2 intrus. Ils savent qu’ils le sont.',
        DERNIERE_CHANCE_AVEC_SANS_MOT,
        'Le joueur sans mot bluffe. Il joue avec les intrus, puis pour lui seul s’ils sont tous éliminés.',
      ],
    );
  });

  it('garde le rappel habituel sans la variante', () => {
    for (const intrusLeSait of [false, undefined]) {
      assert.deepEqual(
        rappelDeLaPartie({ nombreIntrus: 2, joueurSansMot: false, dindon: false, intrusLeSait }),
        [
          'Tout le monde a le même mot, sauf les 2 intrus. Ils ne savent pas qu’ils le sont.',
          DERNIERE_CHANCE,
        ],
      );
    }
  });

  it('résume la variante en tête du volet des variantes', () => {
    assert.equal(resumeVariantes(false, null, true), 'L’intrus le sait');
    assert.equal(
      resumeVariantes(true, 2, true),
      'L’intrus le sait · contrainte du tour · minuteur de 2 min',
    );
    assert.equal(resumeVariantes(true, null, false), 'Contrainte du tour');
  });
});

describe('inséparables', () => {
  it('décrit les inséparables : ce qu’ils savent, ce qui leur arrive et avec qui ils gagnent', () => {
    assert.equal(
      descriptionRoleEnOption('inseparables'),
      'Deux civils tirés au sort sont liés. Chacun lit le prénom de l’autre sous son mot. Si l’un est éliminé, l’autre sort avec lui. Ils gagnent avec les civils.',
    );
  });

  it('rappelle les inséparables à la table, après les autres rôles en option et avant le minuteur', () => {
    assert.deepEqual(
      rappelDeLaPartie({
        nombreIntrus: 1,
        joueurSansMot: true,
        dindon: true,
        inseparables: true,
        minuteurDiscussion: 2,
      }),
      [
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        DERNIERE_CHANCE_AVEC_SANS_MOT,
        'Le joueur sans mot bluffe. Il joue avec les intrus, puis pour lui seul s’ils sont tous éliminés.',
        'Le dindon a le mot des civils. Il veut se faire éliminer.',
        'Deux civils sont inséparables. Si l’un est éliminé, l’autre sort avec lui.',
        'Avant chaque vote, vous avez 2 minutes pour discuter.',
      ],
    );
  });

  it('ne rappelle pas les inséparables quand la partie n’en a pas', () => {
    for (const inseparables of [false, undefined]) {
      assert.deepEqual(
        rappelDeLaPartie({ nombreIntrus: 1, joueurSansMot: false, dindon: false, inseparables }),
        [
          'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
          DERNIERE_CHANCE,
        ],
      );
    }
  });

  it('écrit sur le papier le prénom de l’inséparable et ce que le lien change', () => {
    assert.equal(mentionInseparable('Bruno'), 'Ton inséparable : Bruno. Vous sortez ensemble.');
  });

  it('révèle les deux inséparables d’un coup, le joueur éliminé d’abord', () => {
    assert.equal(
      titreRevelation('Alice', 'civil', 'Bruno'),
      'Alice et Bruno avaient le mot des civils',
    );
    assert.equal(titreRevelation('Alice', 'civil', null), 'Alice avait le mot des civils');
    assert.equal(libelleRoleRevele('civil', true), 'Civils');
    assert.equal(libelleRoleRevele('civil', false), 'Civil');
    assert.equal(libelleRoleRevele('dindon', false), 'Dindon');
  });

  it('explique à la révélation pourquoi le second sort, puis la suite de la partie', () => {
    assert.equal(
      texteRevelation('Alice', 'civil', 'tour-suivant', 'Bruno'),
      'Alice et Bruno étaient inséparables : Bruno sort aussi. La partie continue.',
    );
    assert.equal(
      texteRevelation('Alice', 'civil', 'fin', 'Bruno'),
      'Alice et Bruno étaient inséparables\u00a0: Bruno sort aussi. Il ne reste plus assez de civils\u00a0: la partie est finie.',
    );
    assert.equal(
      texteRevelation('Alice', 'civil', 'tour-suivant', null),
      texteRevelation('Alice', 'civil', 'tour-suivant'),
    );
  });

  it('dit en fin de partie qui étaient les inséparables, après les autres annonces', () => {
    const camille = { prenom: 'Camille' };
    const lea = { prenom: 'Léa', elimine: true };
    const alice = { prenom: 'Alice' };
    const bruno = { prenom: 'Bruno' };
    assert.equal(
      annonceInseparables(['Alice', 'Bruno']),
      'Les inséparables étaient Alice et Bruno',
    );
    assert.deepEqual(
      annoncesDeFin({
        vainqueur: 'civils',
        intrus: [camille],
        sansMot: null,
        dindon: lea,
        inseparables: [alice, bruno],
      }).slice(1),
      [
        {
          role: 'dindon',
          joueurs: [lea],
          texte: 'Le dindon était Léa, qui s’est fait éliminer',
        },
        {
          role: 'inseparables',
          joueurs: [alice, bruno],
          texte: 'Les inséparables étaient Alice et Bruno',
        },
      ],
    );
    assert.deepEqual(
      annoncesDeFin({
        vainqueur: 'civils',
        intrus: [camille],
        sansMot: null,
        inseparables: [],
      }).map((annonce) => annonce.role),
      ['intrus'],
    );
  });

  it('ajoute les inséparables au résumé des rôles, en dernier', () => {
    assert.equal(resumeRoles(1, false, false, true), '1 intrus · inséparables');
    assert.equal(
      resumeRoles(2, true, true, true),
      '2 intrus · joueur sans mot · dindon · inséparables',
    );
    assert.equal(resumeRoles(1, false, true, false), '1 intrus · dindon');
  });

  it('explique pourquoi les inséparables sont indisponibles, autres rôles choisis compris', () => {
    assert.equal(
      explicationIndisponible(6, 1, false, false),
      'Possible à partir de 6 joueurs avec 1 intrus.',
    );
    assert.equal(
      explicationIndisponible(6, 1, false, true),
      'Possible à partir de 6 joueurs avec 1 intrus et un dindon.',
    );
    assert.equal(
      explicationIndisponible(7, 1, true, true),
      'Possible à partir de 7 joueurs avec 1 intrus, un joueur sans mot et un dindon.',
    );
  });
});

describe('vote secret', () => {
  it('décrit la variante : chacun vote à son tour, jamais pour soi, et l’égalité se revote en secret', () => {
    assert.equal(
      descriptionVoteSecret(),
      'Chacun vote à son tour, en secret, sur le téléphone. On ne vote pas pour soi. Le téléphone donne ensuite les voix et l’éliminé. En cas d’égalité, vous revotez en secret entre les ex æquo.',
    );
  });

  it('résume le volet des variantes avec le vote secret, après le minuteur', () => {
    assert.equal(resumeVariantes(false, null, false, true), 'Vote secret');
    assert.equal(
      resumeVariantes(true, 2, true, true),
      'L’intrus le sait · contrainte du tour · minuteur de 2 min · vote secret',
    );
    assert.equal(resumeVariantes(false, null, false, false), 'Aucune');
  });

  it('rappelle au premier tour que le vote est secret, en dernière ligne', () => {
    assert.deepEqual(
      rappelDeLaPartie({
        nombreIntrus: 1,
        joueurSansMot: false,
        dindon: false,
        minuteurDiscussion: 2,
        voteSecret: true,
      }),
      [
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        DERNIERE_CHANCE,
        'Avant chaque vote, vous avez 2 minutes pour discuter.',
        'Le vote est secret, sur le téléphone. On ne vote pas pour soi.',
      ],
    );
  });

  it('dit à qui passer le téléphone, et où en est le vote', () => {
    assert.equal(
      chapeauPassageVote('Bruno', 2, 5),
      'Vote 2 sur 5. Bruno, garde l’écran pour toi\u00a0: ton vote reste secret.',
    );
  });

  it('demande au votant pour qui il vote, et confirme son choix', () => {
    assert.equal(titreBulletin('Chloé'), 'Chloé, pour qui votes-tu\u00a0?');
    assert.equal(libelleVoteContre('David'), 'Voter contre David');
  });

  it('accorde le nombre de voix', () => {
    assert.equal(libelleVoix(0), 'aucune voix');
    assert.equal(libelleVoix(1), '1 voix');
    assert.equal(libelleVoix(3), '3 voix');
  });

  it('annonce le joueur désigné, ou les ex æquo à départager', () => {
    assert.equal(annonceDepouillement('Chloé', []), 'Chloé a reçu le plus de voix.');
    assert.equal(
      annonceDepouillement(null, ['Bruno', 'David']),
      'Égalité entre Bruno et David\u00a0: revotez en secret entre les ex æquo.',
    );
  });
});

describe('indices chronométrés', () => {
  it('décrit la variante : 10 secondes par indice, sans rien bloquer', () => {
    assert.equal(
      descriptionIndicesChronometres(),
      'Chacun a 10 secondes pour donner son indice. Le chrono part quand la table est prête. Le temps ne bloque rien\u00a0: un dépassement s’affiche, et la table en tire ses conclusions.',
    );
  });

  it('résume le volet des variantes avec les indices chronométrés, après la contrainte du tour', () => {
    assert.equal(resumeVariantes(false, null, false, false, true), 'Indices chronométrés');
    assert.equal(
      resumeVariantes(true, 2, true, true, true),
      'L’intrus le sait · contrainte du tour · indices chronométrés · minuteur de 2 min · vote secret',
    );
  });

  it('fait lancer le chrono du premier joueur', () => {
    assert.equal(libelleLancerLeChrono('Bruno'), 'Lancer le chrono de Bruno');
    assert.equal(libelleLancerLeChrono('Alice'), 'Lancer le chrono d’Alice');
  });

  it('rappelle au premier tour les 10 secondes par indice, avant le minuteur et le vote secret', () => {
    assert.deepEqual(
      rappelDeLaPartie({
        nombreIntrus: 1,
        joueurSansMot: false,
        dindon: false,
        indicesChronometres: true,
        minuteurDiscussion: 1,
        voteSecret: true,
      }),
      [
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        DERNIERE_CHANCE,
        'Chacun a 10 secondes pour donner son indice.',
        'Avant chaque vote, vous avez 1 minute pour discuter.',
        'Le vote est secret, sur le téléphone. On ne vote pas pour soi.',
      ],
    );
  });

  it('dit à qui est la parole, puis à qui la passer', () => {
    assert.equal(consigneParole('Bruno'), 'À toi, Bruno\u00a0: ton indice en 10 secondes.');
    assert.equal(libellePasserLaParole('Chloé'), 'Au tour de Chloé');
  });

  it('affiche le temps restant, puis le dépassement', () => {
    assert.equal(libelleTempsDeParole({ restantes: 10, depassement: 0 }), '10 s');
    assert.equal(libelleTempsDeParole({ restantes: 1, depassement: 0 }), '1 s');
    assert.equal(libelleTempsDeParole({ restantes: 0, depassement: 0 }), 'Temps écoulé');
    assert.equal(libelleTempsDeParole({ restantes: 0, depassement: 4 }), 'Temps dépassé de 4 s');
  });
});

describe('enquêteur', () => {
  it('décrit le rôle : un civil, une enquête, une réponse que lui seul voit, pendant le vote secret', () => {
    assert.equal(
      descriptionRoleEnOption('enqueteur'),
      'C’est un civil tiré au sort, et il le sait. Une seule fois dans la partie, pendant le vote secret, il choisit un joueur. Le téléphone lui dit, à lui seul, si ce joueur a le mot des civils. C’est oui pour le dindon, non pour le joueur sans mot et les intrus. Il gagne avec les civils.',
    );
  });

  it('dit sous l’option qu’il se joue avec le vote secret', () => {
    assert.equal(
      conditionEnqueteur(),
      'Se joue avec le vote secret\u00a0: coche-le dans les variantes.',
    );
  });

  it('rappelle au premier tour qu’un civil est l’enquêteur, après les inséparables', () => {
    assert.deepEqual(
      rappelDeLaPartie({
        nombreIntrus: 1,
        joueurSansMot: false,
        dindon: false,
        inseparables: true,
        enqueteur: true,
        voteSecret: true,
      }),
      [
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        DERNIERE_CHANCE,
        'Deux civils sont inséparables. Si l’un est éliminé, l’autre sort avec lui.',
        'Un civil est l’enquêteur. Une fois, en votant, il apprend si un joueur a le mot des civils.',
        'Le vote est secret, sur le téléphone. On ne vote pas pour soi.',
      ],
    );
  });

  it('résume le volet des rôles avec l’enquêteur, en dernier', () => {
    assert.equal(resumeRoles(1, false, false, false, true), '1 intrus · enquêteur');
    assert.equal(
      resumeRoles(2, true, true, true, true),
      '2 intrus · joueur sans mot · dindon · inséparables · enquêteur',
    );
  });

  it('explique pourquoi l’enquêteur est indisponible, inséparables compris', () => {
    assert.equal(
      explicationIndisponible(9, 2, true, true, true),
      'Possible à partir de 9 joueurs avec 2 intrus, un joueur sans mot, un dindon et des inséparables.',
    );
    assert.equal(explicationIndisponible(5, 1), 'Possible à partir de 5 joueurs avec 1 intrus.');
  });

  it('écrit sous le mot de l’enquêteur ce qu’il pourra faire', () => {
    assert.equal(
      mentionEnqueteur(),
      'Tu es l’enquêteur\u00a0: en votant, tu pourras enquêter une fois.',
    );
  });

  it('donne la réponse de l’enquête, et le geste qui la demande', () => {
    assert.equal(texteEnquete('Bruno', true), 'Bruno a le mot des civils.');
    assert.equal(texteEnquete('Chloé', false), 'Chloé n’a pas le mot des civils.');
    assert.equal(libelleEnqueterSur('David'), 'Enquêter sur David');
  });

  it('annonce l’enquêteur à l’écran de fin, après les autres rôles', () => {
    const camille = { prenom: 'Camille' };
    const joris = { prenom: 'Joris' };
    assert.equal(annonceEnqueteur('Joris'), 'L’enquêteur était Joris');
    assert.deepEqual(
      annoncesDeFin({ vainqueur: 'civils', intrus: [camille], sansMot: null, enqueteur: joris }).at(
        -1,
      ),
      { role: 'enqueteur', joueurs: [joris], texte: 'L’enquêteur était Joris' },
    );
  });
});
