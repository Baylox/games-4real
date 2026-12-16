import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM, MANCHES_POSSIBLES } from '../domaine/configuration';
import { NUMERO_MAXIMUM, NUMERO_MINIMUM } from '../domaine/numeros';
import { BONUS_DU_CAPITAINE, POINTS_PAR_BONNE_PLACE } from '../domaine/points';
import type { CodeErreur } from '../domaine/types';
import { THEMES_DE_1_A_10 } from '../session/donnees';
import {
  aideModeLecture,
  annonceCapitaine,
  annonceDeplacement,
  bilanFin,
  chapeauLecture,
  consigneApresRevelation,
  consigneLecture,
  consigneRangement,
  consigneReponses,
  echelleDuTheme,
  enonceDuTheme,
  libelleBonnesPlaces,
  libelleDescendre,
  libelleManche,
  libelleModeLecture,
  libelleMonter,
  libelleNombreDeManches,
  libellePlace,
  libelleSuiteLecture,
  libelleSuiteRevelation,
  messageConfiguration,
  messageJoueursManquants,
  passageAuCapitaine,
  reglesDuJeu,
  texteBonus,
  titreFin,
  titreLecture,
  titreRangement,
  titreReponses,
  titreRevelation,
} from './libelles';

const CADEAU = { sujet: 'Un cadeau de Noël', petit: 'le pire', grand: 'le plus beau' };

describe('règles de De 1 à 10', () => {
  const regles = reglesDuJeu();
  const texte = regles.join(' ');

  it('affiche exactement ces règles', () => {
    assert.deepEqual(regles, [
      'Le téléphone affiche un thème et son échelle, par exemple «\u00a0Un cadeau de Noël, du pire (1) au plus beau (10)\u00a0».',
      'À chaque manche, un capitaine est désigné, à tour de rôle dans l’ordre de la tablée.',
      'Le téléphone passe de main en main\u00a0: chacun, capitaine compris, lit en secret son numéro, de 1 à 10. Tous les numéros sont différents.',
      'Le numéro se lit avec le bouton sous la papillote, jamais en touchant la papillote, selon le réglage «\u00a0Lecture du numéro\u00a0».',
      'Chacun donne à voix haute une réponse au thème qui correspond à son numéro, sans jamais dire de chiffre.',
      'Le capitaine range ensuite les joueurs sur le téléphone, du plus petit numéro au plus grand, en discutant avec la table.',
      'À la révélation, chaque joueur rangé à la bonne place marque 1 point. Si tout l’ordre est juste, le capitaine marque 2 points de plus.',
      'Une partie se joue de 3 à 10 joueurs, en 3 ou 5 manches. Les joueurs en pause ne jouent pas.',
      'À la fin, celui qui a le plus de points gagne, et les points rejoignent le classement de la soirée.',
    ]);
  });

  it('annonce les numéros que le jeu distribue vraiment', () => {
    assert.ok(texte.includes(`de ${NUMERO_MINIMUM} à ${NUMERO_MAXIMUM}.`));
  });

  it('annonce les points que le jeu donne vraiment', () => {
    assert.equal(POINTS_PAR_BONNE_PLACE, 1);
    assert.equal(BONUS_DU_CAPITAINE, 2);
    assert.ok(texte.includes('à la bonne place marque 1 point'));
    assert.ok(texte.includes('le capitaine marque 2 points de plus'));
  });

  it('annonce le nombre de joueurs et de manches que le jeu accepte vraiment', () => {
    assert.ok(texte.includes(`de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs`));
    assert.deepEqual([...MANCHES_POSSIBLES], [3, 5]);
    assert.ok(texte.includes('en 3 ou 5 manches'));
  });

  it('prend son exemple dans les thèmes du jeu', () => {
    const exemple = THEMES_DE_1_A_10.find((theme) => theme.sujet === CADEAU.sujet);

    assert.ok(exemple !== undefined);
    assert.ok(texte.includes(enonceDuTheme(exemple)));
  });

  it('respecte la typographie française', () => {
    assert.doesNotMatch(texte, /['"]/);
    assert.doesNotMatch(texte, /[^\u00a0\u202f][:;!?»]/);
    assert.doesNotMatch(texte, /«[^\u00a0\u202f]/);
  });
});

describe('énoncé du thème', () => {
  it('dit l’échelle du plus petit numéro au plus grand', () => {
    assert.equal(echelleDuTheme(CADEAU), 'du pire (1) au plus beau (10)');
    assert.equal(enonceDuTheme(CADEAU), 'Un cadeau de Noël, du pire (1) au plus beau (10)');
  });

  it('accorde « de » et « à » avec l’article de chaque borne', () => {
    assert.equal(
      echelleDuTheme({ sujet: 'Une odeur', petit: 'la plus affreuse', grand: 'la plus agréable' }),
      'de la plus affreuse (1) à la plus agréable (10)',
    );
    assert.equal(
      echelleDuTheme({ sujet: 'Des vacances', petit: 'les pires', grand: 'les plus belles' }),
      'des pires (1) aux plus belles (10)',
    );
    assert.equal(
      echelleDuTheme({ sujet: 'Un outil', petit: 'l’inutile', grand: 'l’indispensable' }),
      'de l’inutile (1) à l’indispensable (10)',
    );
  });

  it('donne un énoncé sans faute d’accord à chaque thème du jeu', () => {
    for (const theme of THEMES_DE_1_A_10) {
      const echelle = echelleDuTheme(theme);

      assert.match(
        echelle,
        /^(du|de la|de l’|des) .+ \(1\) (au|à la|à l’|aux) .+ \(10\)$/,
        echelle,
      );
      assert.doesNotMatch(echelle, /\b(de le|de les|à le|à les)\b/, echelle);
    }
  });
});

describe('libellés de la configuration', () => {
  it('accorde « manche »', () => {
    assert.equal(libelleNombreDeManches(1), '1 manche');
    assert.equal(libelleNombreDeManches(3), '3 manches');
  });

  it('dit qu’il manque des joueurs', () => {
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 3 joueurs pour jouer à De 1 à 10. Ajoute ceux qui manquent.',
    );
  });

  it('a un message pour chaque erreur de configuration', () => {
    const attendus: Record<CodeErreur, string> = {
      PAS_ASSEZ_DE_JOUEURS: 'Il faut au moins 3 joueurs pour jouer à De 1 à 10.',
      TROP_DE_JOUEURS:
        'De 1 à 10 se joue à 10 joueurs au plus\u00a0: mets des joueurs en pause depuis la liste des joueurs.',
      PRENOM_VIDE: 'Un joueur n’a pas de prénom.',
      PRENOM_EN_DOUBLE: 'Deux joueurs portent le même prénom.',
      NOMBRE_DE_MANCHES_INVALIDE: 'Choisis 3 ou 5 manches.',
      AUCUN_THEME: 'Il n’y a aucun thème à jouer.',
      PLACE_INVALIDE: 'Cette place n’existe pas.',
    };
    for (const [code, message] of Object.entries(attendus)) {
      assert.equal(messageConfiguration(code as CodeErreur), message);
    }
  });

  it('nomme les deux façons de lire son numéro', () => {
    assert.equal(libelleModeLecture('maintenir'), 'Maintenir appuyé');
    assert.equal(libelleModeLecture('toucher'), 'Toucher pour afficher, toucher pour cacher');
    assert.equal(aideModeLecture('maintenir'), null);
    assert.equal(aideModeLecture('toucher'), 'Le numéro se cache tout seul après 10 secondes.');
  });
});

describe('libellés de la lecture du numéro', () => {
  it('invite à passer le téléphone et à cacher l’écran', () => {
    assert.equal(titreLecture('Bruno'), 'Passe le téléphone à Bruno');
    assert.equal(
      chapeauLecture('Bruno', false),
      'Bruno, garde l’écran pour toi. Les autres, regardez ailleurs.',
    );
  });

  it('rappelle au capitaine qu’il l’est', () => {
    assert.equal(
      chapeauLecture('Alice', true),
      'Alice, tu es le capitaine de cette manche. Garde l’écran pour toi. Les autres, regardez ailleurs.',
    );
  });

  it('dit quel geste montre et cache le numéro, selon le réglage', () => {
    assert.equal(consigneLecture('maintenir', false), 'Maintiens ici pour lire ton numéro');
    assert.equal(consigneLecture('maintenir', true), 'Relâche pour cacher ton numéro');
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour lire ton numéro');
    assert.equal(consigneLecture('toucher', true), 'Touche encore pour cacher ton numéro');
  });

  it('passe au joueur suivant, puis aux réponses', () => {
    assert.equal(libelleSuiteLecture(false), 'Joueur suivant');
    assert.equal(libelleSuiteLecture(true), 'Tout le monde a lu');
  });

  it('situe la manche et son capitaine', () => {
    assert.equal(libelleManche(2, 5), 'Manche 2 sur 5');
    assert.equal(annonceCapitaine('Chloé'), 'Capitaine\u00a0: Chloé');
  });
});

describe('libellés des réponses et du rangement', () => {
  it('donne la consigne des réponses, sans chiffre', () => {
    assert.equal(titreReponses(), 'À vous de parler');
    assert.equal(
      consigneReponses(),
      'Chacun donne à voix haute une réponse qui correspond à son numéro, sans jamais dire de chiffre.',
    );
    assert.equal(
      passageAuCapitaine('Alice'),
      'Quand tout le monde a parlé, passe le téléphone à Alice, qui range les joueurs.',
    );
  });

  it('donne la consigne du rangement', () => {
    assert.equal(titreRangement('Alice'), 'Alice, range les joueurs');
    assert.equal(
      consigneRangement(),
      'Du plus petit numéro, en haut, au plus grand, en bas. Discutes-en avec la table.',
    );
  });

  it('nomme les boutons de chaque joueur pour le lecteur d’écran', () => {
    assert.equal(libelleMonter('Bruno'), 'Monter Bruno');
    assert.equal(libelleDescendre('Bruno'), 'Descendre Bruno');
  });

  it('annonce la nouvelle place du joueur déplacé', () => {
    assert.equal(annonceDeplacement('Bruno', 1, 4), 'Bruno est à la place 1 sur 4.');
  });
});

describe('libellés de la révélation', () => {
  it('résume le rangement du capitaine', () => {
    assert.equal(titreRevelation(4, 4), 'Tout est dans l’ordre\u00a0!');
    assert.equal(titreRevelation(0, 4), 'Personne n’est à sa place');
    assert.equal(titreRevelation(1, 4), '1 joueur sur 4 à sa place');
    assert.equal(titreRevelation(2, 4), '2 joueurs sur 4 à leur place');
  });

  it('dit si le joueur est à sa place, sans compter sur la couleur', () => {
    assert.equal(libellePlace(true), 'à sa place');
    assert.equal(libellePlace(false), 'pas à sa place');
  });

  it('annonce le bonus du capitaine, ou son absence', () => {
    assert.equal(
      texteBonus('Alice', true, 2),
      'Ordre sans faute\u00a0: Alice, capitaine, marque 2 points de plus.',
    );
    assert.equal(
      texteBonus('Alice', false, 2),
      'Pas de bonus pour Alice, capitaine\u00a0: il fallait tout l’ordre juste.',
    );
  });

  it('annonce la suite', () => {
    assert.equal(libelleSuiteRevelation(false), 'Manche suivante');
    assert.equal(libelleSuiteRevelation(true), 'Voir les résultats');
    assert.equal(
      consigneApresRevelation('Bruno'),
      'Bruno sera le capitaine de la manche suivante.',
    );
    assert.equal(consigneApresRevelation(null), 'C’était la dernière manche.');
  });
});

describe('libellés de la fin de partie', () => {
  it('annonce le ou les gagnants', () => {
    assert.equal(titreFin(['Alice'], 4), 'Alice gagne la partie');
    assert.equal(titreFin(['Alice', 'Chloé'], 4), 'Alice et Chloé gagnent la partie');
  });

  it('parle d’égalité quand toute la table a le même nombre de points', () => {
    assert.equal(titreFin(['Alice', 'Bruno', 'Chloé'], 3), 'Égalité parfaite');
  });

  it('rappelle le nombre de manches jouées', () => {
    assert.equal(bilanFin(3), '3 manches jouées.');
  });

  it('compte les bonnes places de chacun', () => {
    assert.equal(libelleBonnesPlaces(0), 'jamais à sa place');
    assert.equal(libelleBonnesPlaces(1), '1 fois à sa place');
    assert.equal(libelleBonnesPlaces(3), '3 fois à sa place');
  });
});
