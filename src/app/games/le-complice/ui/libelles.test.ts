import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
} from '../domaine/configuration';
import {
  POINTS_DU_COMPLICE_INAPERCU,
  POINTS_PAR_BONNE_REPONSE,
  POINTS_POUR_LE_COMPLICE_DESIGNE,
} from '../domaine/points';
import {
  JOUEURS_D_UNE_GRANDE_TABLE,
  QUESTIONS_PAR_MANCHE,
  QUESTIONS_PAR_MANCHE_A_UNE_GRANDE_TABLE,
} from '../domaine/questions';
import type { CodeErreur } from '../domaine/types';
import {
  aideComplice,
  conseilComplice,
  aideCompliceDemasqueRuine,
  bilanFin,
  chapeauPassageQuiz,
  chapeauRole,
  chapeauVote,
  consigneLecture,
  descriptionSons,
  descriptionVibrations,
  detailDesPoints,
  exempleDeManche,
  libelleCommencerLeQuiz,
  libelleFoisComplice,
  libelleManche,
  libelleQuestion,
  libelleScore,
  libelleSuiteRevelation,
  legendeRole,
  libelleSuiteRole,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
  resumeFamilles,
  texteRevelation,
  texteRole,
  titreConfirmationVote,
  titreFin,
  titrePassage,
  titreRevelation,
} from './libelles';

describe('règles du Complice', () => {
  const regles = reglesDuJeu();
  const texte = regles.join(' ');

  it('affiche exactement ces règles', () => {
    assert.deepEqual(regles, [
      'Chacun répond en secret à un petit quiz, mais un complice voit les bonnes réponses : à vous de le démasquer d’après les scores.',
      'De 4 à 10 joueurs présents (les joueurs en pause ne jouent pas), en 3 ou 5 manches. Un seul complice par manche, tiré au hasard à chaque manche.',
      'Trois tours du téléphone par manche : les rôles, le quiz, le vote. Rôle, réponses et vote se font en secret ; l’écran de chacun se referme avant de passer le téléphone.',
      'Une manche compte 5 questions, 3 à partir de 7 joueurs, les mêmes pour toute la table. Pendant le quiz, le complice voit la bonne réponse de chaque question surlignée ; les autres non.',
      'Les questions sont tirées au sort dans les familles cochées, et ne reviennent pas tant qu’il en reste d’autres. La famille «\u00a0Pour les petits\u00a0» réunit des questions faciles, dès 6 ans.',
      'Le téléphone corrige seul, affiche les scores de la manche à toute la table, puis recueille les votes et les compte seul.',
      'Points : 1 point par bonne réponse ; 2 points de plus pour chaque joueur qui a désigné le complice ; 3 points de plus pour le complice si moins de la moitié des autres l’ont désigné.',
      'Avec l’option «\u00a0Complice démasqué, complice ruiné\u00a0», le complice démasqué (désigné par au moins la moitié des autres) ne marque rien de la manche, pas même ses bonnes réponses.',
      'À la fin de la partie, chacun voit les points qu’il a gagnés ; ils rejoignent le classement de la soirée.',
    ]);
  });

  it('annonce le nombre de joueurs, de manches et de questions que le jeu accepte vraiment', () => {
    assert.equal(JOUEURS_MINIMUM, 4);
    assert.equal(JOUEURS_MAXIMUM, 10);
    assert.deepEqual(MANCHES_POSSIBLES, [3, 5]);
    assert.equal(QUESTIONS_PAR_MANCHE, 5);
    assert.equal(QUESTIONS_PAR_MANCHE_A_UNE_GRANDE_TABLE, 3);
    assert.equal(JOUEURS_D_UNE_GRANDE_TABLE, 7);
    assert.ok(texte.includes('De 4 à 10 joueurs'));
    assert.ok(texte.includes('en 3 ou 5 manches'));
    assert.ok(texte.includes('Une manche compte 5 questions, 3 à partir de 7 joueurs'));
  });

  it('annonce les points que le jeu donne vraiment', () => {
    assert.equal(POINTS_PAR_BONNE_REPONSE, 1);
    assert.equal(POINTS_POUR_LE_COMPLICE_DESIGNE, 2);
    assert.equal(POINTS_DU_COMPLICE_INAPERCU, 3);
    assert.ok(texte.includes('1 point par bonne réponse'));
    assert.ok(texte.includes('2 points de plus pour chaque joueur qui a désigné le complice'));
    assert.ok(texte.includes('3 points de plus pour le complice si moins de la moitié'));
  });

  it('dit que les questions viennent des familles cochées, et parle de la famille pour les petits', () => {
    const regle = regles.find((candidate) => candidate.includes('familles cochées'));
    assert.ok(regle !== undefined);
    assert.ok(regle.includes('ne reviennent pas tant qu’il en reste d’autres'));
    assert.ok(regle.includes('«\u00a0Pour les petits\u00a0»'));
    assert.ok(regle.includes('dès 6 ans'));
  });

  it('explique l’option « Complice démasqué, complice ruiné », dans les règles et sous la case', () => {
    assert.equal(
      aideCompliceDemasqueRuine(),
      'Le complice démasqué (désigné par au moins la moitié des autres) ne marque rien de la manche, pas même ses bonnes réponses.',
    );
    assert.ok(
      regles.some(
        (regle) =>
          regle.includes('«\u00a0Complice démasqué, complice ruiné\u00a0»') &&
          regle.includes('ne marque rien de la manche'),
      ),
    );
    assert.doesNotMatch(aideCompliceDemasqueRuine(), /['"]| [:;?!]/);
  });

  it('respecte la typographie française', () => {
    for (const regle of regles) {
      assert.doesNotMatch(regle, /['"]| [:;?!]/, regle);
    }
  });
});

describe('exemple d’une manche', () => {
  const exemple = exempleDeManche();

  it('raconte une manche d’Alice, Bruno, Chloé et David, pas à pas', () => {
    assert.equal(exemple.intro, 'Alice, Bruno, Chloé et David jouent.');
    assert.deepEqual(exemple.etapes, [
      'Le téléphone fait le tour : chacun lit en secret son rôle. Chloé est la complice.',
      'Le téléphone refait le tour : chacun répond seul aux 5 mêmes questions à trois choix (« Combien de pattes a une araignée ? 6, 8 ou 10 »). Chloé voit la bonne réponse surlignée.',
      'Le téléphone affiche les scores : Alice 3/5, Bruno 2/5, Chloé 4/5, David 5/5.',
      'La table discute : « David, 5 sur 5, c’est louche… »',
      'Le téléphone refait le tour : chacun désigne en secret son suspect (pas soi-même).',
      'Révélation : 1 point par bonne réponse ; 2 points de plus pour chaque joueur qui a désigné la complice ; 3 points de plus pour la complice si moins de la moitié des autres l’ont désignée.',
    ]);
  });

  it('respecte la typographie française', () => {
    for (const etape of [exemple.intro, ...exemple.etapes]) {
      assert.doesNotMatch(etape, /['"]| [:;?!]|« | »/, etape);
    }
  });
});

describe('configuration', () => {
  it('dit pourquoi on ne peut pas lancer la partie', () => {
    const attendus: Record<CodeErreur, string> = {
      PAS_ASSEZ_DE_JOUEURS: 'Il faut au moins 4 joueurs pour jouer au Complice.',
      TROP_DE_JOUEURS: 'Le complice se joue à 10 joueurs au plus.',
      PRENOM_VIDE: 'Un joueur n’a pas de prénom.',
      PRENOM_EN_DOUBLE: 'Deux joueurs portent le même prénom.',
      NOMBRE_DE_MANCHES_INVALIDE: 'Choisis 3 ou 5 manches.',
      PAS_ASSEZ_DE_QUESTIONS: 'Il n’y a pas assez de questions pour jouer.',
      CHOIX_INVALIDE: 'Cette réponse n’est pas l’un des trois choix.',
      SUSPECT_INVALIDE: 'Désigne un autre joueur que toi.',
      AUCUNE_FAMILLE: 'Coche au moins une famille de questions pour lancer la partie.',
      COMPLICE_RUINE_INVALIDE: 'Coche ou décoche «\u00a0Complice démasqué, complice ruiné\u00a0».',
    };
    for (const [code, message] of Object.entries(attendus)) {
      assert.equal(messageConfiguration(code as CodeErreur), message, code);
    }
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 4 joueurs pour jouer au Complice. Ajoute ceux qui manquent.',
    );
  });

  it('résume les familles de questions cochées', () => {
    assert.equal(
      resumeFamilles(['Pour tout le monde', 'Pour les petits'], 2),
      'Toutes les familles',
    );
    assert.equal(resumeFamilles(['Pour les petits'], 2), 'Pour les petits');
    assert.equal(resumeFamilles(['Pour tout le monde'], 2), 'Pour tout le monde');
    assert.equal(resumeFamilles(['Pour tout le monde', 'Histoire'], 3), '2 familles');
    assert.equal(resumeFamilles([], 2), 'Aucune famille');
  });

  it('propose 3 manches par défaut', () => {
    assert.equal(MANCHES_PAR_DEFAUT, 3);
  });

  it('dit quand le téléphone sonne et vibre', () => {
    assert.equal(
      descriptionSons(),
      'Deux notes quand le complice est dévoilé, et une fanfare à la fin de la partie.',
    );
    assert.equal(descriptionVibrations(), 'Le téléphone vibre quand le complice est dévoilé.');
  });
});

describe('tour des rôles', () => {
  it('fait passer le téléphone et demande aux autres de regarder ailleurs', () => {
    assert.equal(titrePassage('Chloé'), 'Passe le téléphone à Chloé');
    assert.equal(
      chapeauRole('Chloé'),
      'Chloé, garde l’écran pour toi. Les autres, regardez ailleurs.',
    );
    assert.equal(libelleManche(2, 3), 'Manche 2 sur 3');
  });

  it('dit comment lire son rôle, selon le réglage d’affichage', () => {
    assert.equal(consigneLecture('maintenir', false), 'Maintiens ici pour lire ton rôle');
    assert.equal(consigneLecture('maintenir', true), 'Relâche pour cacher ton rôle');
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour lire ton rôle');
    assert.equal(consigneLecture('toucher', true), 'Touche encore pour cacher ton rôle');
  });

  it('annonce le rôle en quelques mots, qui tiennent sur le petit papier sans le faire grandir', () => {
    assert.equal(texteRole(true), 'Tu es complice');
    assert.equal(texteRole(false), 'Tu n’es pas complice');
    assert.equal(legendeRole(), 'Ton rôle');
  });

  it('passe au joueur suivant, puis au quiz après le dernier', () => {
    assert.equal(libelleSuiteRole(false), 'Joueur suivant');
    assert.equal(libelleSuiteRole(true), 'Passer au quiz');
  });
});

describe('tour du quiz', () => {
  it('fait passer le téléphone avant les questions', () => {
    assert.equal(
      chapeauPassageQuiz('David', 5),
      'David, réponds seul aux 5 questions, sans montrer l’écran.',
    );
    assert.equal(
      chapeauPassageQuiz('Gaston', 3),
      'Gaston, réponds seul aux 3 questions, sans montrer l’écran.',
    );
    assert.equal(libelleCommencerLeQuiz('David'), 'Je suis David, je commence');
  });

  it('numérote les questions', () => {
    assert.equal(libelleQuestion(0, 5), 'Question 1 sur 5');
    assert.equal(libelleQuestion(4, 5), 'Question 5 sur 5');
  });

  it('rappelle au complice qu’il est seul à voir la bonne réponse', () => {
    assert.equal(aideComplice(), 'Toi seul vois la bonne réponse, surlignée.');
  });

  it('conseille au complice de rater exprès quelques questions, avec le bonus du barème', () => {
    assert.equal(POINTS_DU_COMPLICE_INAPERCU, 3);
    assert.equal(
      conseilComplice(),
      'Rate exprès une ou deux questions pour passer inaperçu\u00a0: 3 points de plus si moins de la moitié des autres te désignent.',
    );
  });
});

describe('scores et vote', () => {
  it('écrit un score sur le nombre de questions', () => {
    assert.equal(libelleScore(3, 5), '3/5');
  });

  it('fait voter chacun en secret, et confirmer son choix', () => {
    assert.equal(chapeauVote('Bruno'), 'Bruno, désigne en secret ton suspect.');
    assert.equal(titreConfirmationVote('Chloé'), 'Désigner Chloé ?');
  });
});

describe('révélation', () => {
  it('dévoile le complice en le nommant, sans accord qui supposerait son genre', () => {
    assert.equal(titreRevelation('Chloé'), 'Chloé était complice');
    assert.equal(
      texteRevelation('Marie-Christine', 2, 3, true),
      'Bien vu : 2 joueurs sur 3 ont désigné Marie-Christine.',
    );
    assert.equal(texteRevelation('Bruno', 1, 2, true), 'Bien vu : 1 joueur sur 2 a désigné Bruno.');
    assert.equal(
      texteRevelation('Chloé', 1, 3, false),
      'Raté : seulement 1 joueur sur 3 a désigné Chloé.',
    );
    assert.equal(
      texteRevelation('Chloé', 2, 5, false),
      'Raté : seulement 2 joueurs sur 5 ont désigné Chloé.',
    );
    assert.equal(texteRevelation('Chloé', 0, 4, false), 'Raté : personne n’a désigné Chloé.');
  });

  it('détaille les points de chacun', () => {
    assert.equal(
      detailDesPoints(
        {
          bonnesReponses: 3,
          aDesigneLeComplice: true,
          compliceInapercu: false,
          compliceRuine: false,
          points: 5,
        },
        'Chloé',
        5,
      ),
      '3/5 au quiz, a désigné Chloé : +2',
    );
    assert.equal(
      detailDesPoints(
        {
          bonnesReponses: 2,
          aDesigneLeComplice: false,
          compliceInapercu: false,
          compliceRuine: false,
          points: 2,
        },
        'David',
        5,
      ),
      '2/5 au quiz, a désigné David',
    );
    assert.equal(
      detailDesPoints(
        {
          bonnesReponses: 4,
          aDesigneLeComplice: false,
          compliceInapercu: true,
          compliceRuine: false,
          points: 7,
        },
        'Alice',
        5,
      ),
      '4/5 au quiz, a désigné Alice, bonus de complice : +3',
    );
    assert.equal(
      detailDesPoints(
        {
          bonnesReponses: 5,
          aDesigneLeComplice: false,
          compliceInapercu: false,
          compliceRuine: true,
          points: 0,
        },
        'Alice',
        5,
      ),
      '5/5 au quiz, a désigné Alice, points annulés par les votes\u00a0: 0',
    );
  });

  it('mène à la manche suivante, ou aux résultats après la dernière', () => {
    assert.equal(libelleSuiteRevelation(false), 'Manche suivante');
    assert.equal(libelleSuiteRevelation(true), 'Voir les résultats');
  });
});

describe('fin de partie', () => {
  it('annonce le ou les gagnants', () => {
    assert.equal(titreFin(['Alice'], 4), 'Alice gagne la partie');
    assert.equal(titreFin(['Alice', 'David'], 4), 'Alice et David gagnent la partie');
    assert.equal(titreFin(['Alice', 'Bruno', 'Chloé', 'David'], 4), 'Égalité parfaite');
  });

  it('fait le bilan de la partie', () => {
    assert.equal(bilanFin(3), '3 manches jouées, 3 complices dévoilés.');
    assert.equal(libelleFoisComplice(0), 'jamais complice');
    assert.equal(libelleFoisComplice(1), 'complice 1 fois');
    assert.equal(libelleFoisComplice(2), 'complice 2 fois');
  });
});
