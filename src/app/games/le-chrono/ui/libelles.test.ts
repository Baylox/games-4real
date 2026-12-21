import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
} from '../domaine/configuration';
import { CIBLES_PAR_SERIE } from '../domaine/cible';
import { POINTS_DU_PILE, POINTS_PAR_RANG } from '../domaine/points';
import { DUREE_VISIBLE_EN_MS } from '../domaine/temps';
import type { CodeErreur } from '../domaine/types';
import {
  aideCibles,
  bilanFin,
  consigneChrono,
  consigneEssai,
  consignePassage,
  consigneRevelation,
  descriptionSansDepasser,
  descriptionSansRepere,
  descriptionSons,
  descriptionVibrations,
  detailDuTemps,
  exempleDeManche,
  formaterTemps,
  libelleCible,
  libelleDepasse,
  libelleManche,
  libellePiles,
  libelleRang,
  libelleSerieDeCibles,
  libelleSuiteRevelation,
  messageConfiguration,
  messageInterrompu,
  messageJoueursManquants,
  reglesDuJeu,
  texteRevelation,
  titreFin,
  titrePassage,
  titreRevelation,
  tourDe,
} from './libelles';

const NBSP = ' ';

describe('règles du Chrono à l’aveugle', () => {
  const regles = reglesDuJeu();

  it('affiche exactement ces règles, celles de l’issue', () => {
    assert.deepEqual(regles, [
      'Arrête le chrono le plus près possible de la cible, sans le voir.',
      'De 2 à 12 joueurs présents (les joueurs en pause ne jouent pas), dans l’ordre de la tablée. 3 ou 5 manches (3 par défaut).',
      `La cible change à chaque manche${NBSP}: 10, 15, 20 secondes, puis on recommence (10, 15…). Avec les cibles «${NBSP}Pour les petits${NBSP}»${NBSP}: 6, 8, 10 secondes.`,
      `Chaque joueur a un essai par manche${NBSP}: il touche «${NBSP}Partir${NBSP}», le chrono s’affiche puis disparaît au bout de 3 secondes${NBSP}; il compte dans sa tête et touche «${NBSP}Stop${NBSP}».`,
      `Compter à voix haute, taper du pied ou regarder une autre horloge est interdit${NBSP}: la table y veille.`,
      `Classement de la manche par écart à la cible${NBSP}: 3 points au plus proche, 2 au deuxième, 1 au troisième${NBSP}; des ex æquo au centième marquent autant (et le rang suivant est sauté). «${NBSP}Pile${NBSP}» (moins de 0,01${NBSP}s d’écart)${NBSP}: 3 points de plus.`,
      `Option «${NBSP}Sans dépasser${NBSP}»${NBSP}: qui touche «${NBSP}Stop${NBSP}» après la cible ne marque rien dans la manche et n’est pas classé${NBSP}; les points vont aux plus proches restés sous la cible. Un «${NBSP}pile${NBSP}» n’a pas dépassé.`,
      `Option «${NBSP}Sans repère${NBSP}»${NBSP}: le chrono reste caché dès que le joueur touche «${NBSP}Partir${NBSP}», et il compte seul depuis zéro.`,
      `Les points vont au classement de la soirée${NBSP}; en fin de partie, le téléphone montre les points de chacun et le classement.`,
      'Un essai coupé avant « Stop » (page rechargée, écran quitté, téléphone verrouillé, appel reçu, autre appli ouverte, « Abandonner la partie » touché) est annulé et recommence.',
    ]);
  });

  it('annonce les nombres que le jeu applique vraiment', () => {
    assert.equal(JOUEURS_MINIMUM, 2);
    assert.equal(JOUEURS_MAXIMUM, 12);
    assert.deepEqual(MANCHES_POSSIBLES, [3, 5]);
    assert.equal(MANCHES_PAR_DEFAUT, 3);
    assert.deepEqual(CIBLES_PAR_SERIE, { habituelles: [10, 15, 20], petits: [6, 8, 10] });
    assert.deepEqual(POINTS_PAR_RANG, [3, 2, 1]);
    assert.equal(POINTS_DU_PILE, 3);
    assert.equal(DUREE_VISIBLE_EN_MS, 3_000);
  });

  it('respecte la typographie française : apostrophe courbe, espace insécable avant « : ; ! ? »', () => {
    for (const texte of [...regles, exempleDeManche().intro, ...exempleDeManche().etapes]) {
      assert.ok(!texte.includes("'"), texte);
      assert.ok(!/ [:;!?»]/.test(texte), texte);
      assert.ok(!/« /.test(texte), texte);
      assert.ok(!/\d s\b/.test(texte), texte);
    }
  });
});

describe('exemple de manche', () => {
  it('raconte la manche de l’issue, pas à pas', () => {
    assert.deepEqual(exempleDeManche(), {
      intro: `Alice, Bruno et Chloé jouent${NBSP}; la cible est 10 secondes.`,
      etapes: [
        `Alice touche «${NBSP}Partir${NBSP}». Le chrono s’affiche, puis disparaît au bout de 3 secondes.`,
        `Elle compte dans sa tête, en silence, et touche «${NBSP}Stop${NBSP}»${NBSP}: 9,62${NBSP}s.`,
        `Bruno fait de même${NBSP}: 10,41${NBSP}s. Chloé${NBSP}: 10,08${NBSP}s.`,
        `Au plus près de 10 secondes${NBSP}: Chloé (0,08 d’écart) marque 3 points, Alice (0,38) 2 points, Bruno (0,41) 1 point.`,
        `Un «${NBSP}pile${NBSP}» (moins de 0,01${NBSP}s d’écart) rapporte 3 points de plus.`,
        `Avec l’option «${NBSP}Sans dépasser${NBSP}», Bruno et Chloé ont dépassé 10 secondes${NBSP}: ils ne marquent rien. Alice marque 3 points.`,
      ],
    });
  });
});

describe('temps affichés', () => {
  it('au centième, avec une virgule et une espace insécable avant « s »', () => {
    assert.equal(formaterTemps(962), `9,62${NBSP}s`);
    assert.equal(formaterTemps(1_041), `10,41${NBSP}s`);
    assert.equal(formaterTemps(1_000), `10,00${NBSP}s`);
    assert.equal(formaterTemps(8), `0,08${NBSP}s`);
    assert.equal(formaterTemps(0), `0,00${NBSP}s`);
    assert.equal(formaterTemps(12_345), `123,45${NBSP}s`);
  });

  it('détaille le temps et l’écart de chacun à la révélation', () => {
    assert.equal(detailDuTemps(962, 38), `9,62${NBSP}s, à 0,38${NBSP}s de la cible`);
    assert.equal(detailDuTemps(1_500, 0), `15,00${NBSP}s, pile sur la cible`);
  });
});

describe('libellés de la partie', () => {
  it('le passage du téléphone et l’essai', () => {
    assert.equal(titrePassage('Bruno'), 'Passe le téléphone à Bruno');
    assert.equal(libelleManche(2, 5), 'Manche 2 sur 5');
    assert.equal(
      consignePassage('Bruno', 15),
      `Bruno, touche «${NBSP}C’est moi${NBSP}» quand tu tiens le téléphone${NBSP}: la cible de la manche est 15 secondes.`,
    );
    assert.equal(tourDe('Bruno'), `À toi, Bruno${NBSP}!`);
    assert.equal(libelleCible(20), `Cible${NBSP}: 20 secondes`);
    assert.equal(
      consigneEssai(10),
      `Touche «${NBSP}Partir${NBSP}»${NBSP}: le chrono s’affiche 3 secondes, puis se cache. Compte dans ta tête, en silence, et touche «${NBSP}Stop${NBSP}» à 10 secondes.`,
    );
    assert.equal(
      consigneEssai(10, true),
      `Touche «${NBSP}Partir${NBSP}»${NBSP}: le chrono s’affiche 3 secondes, puis se cache. Compte dans ta tête, en silence, et touche «${NBSP}Stop${NBSP}» à 10 secondes, sans dépasser.`,
    );
    assert.equal(
      consigneEssai(10, false, true),
      `Touche «${NBSP}Partir${NBSP}»${NBSP}: le chrono reste caché dès le départ. Compte dans ta tête depuis zéro, en silence, et touche «${NBSP}Stop${NBSP}» à 10 secondes.`,
    );
    assert.equal(
      consigneEssai(6, true, true),
      `Touche «${NBSP}Partir${NBSP}»${NBSP}: le chrono reste caché dès le départ. Compte dans ta tête depuis zéro, en silence, et touche «${NBSP}Stop${NBSP}» à 6 secondes, sans dépasser.`,
    );
    assert.equal(
      messageInterrompu(),
      `L’essai a été coupé avant «${NBSP}Stop${NBSP}»${NBSP}: il est annulé. Recommence-le depuis le début.`,
    );
  });

  it('le chrono, visible puis caché', () => {
    assert.equal(consigneChrono(true), 'Regarde bien le rythme, le chrono va se cacher.');
    assert.equal(consigneChrono(false), 'Compte dans ta tête, en silence.');
  });

  it('la révélation : qui remporte la manche, sans accord au prénom', () => {
    assert.equal(titreRevelation(['Chloé']), 'Chloé remporte la manche');
    assert.equal(titreRevelation(['Alice', 'Chloé']), 'Alice et Chloé remportent la manche');
    assert.equal(texteRevelation(10), 'Au plus près de 10 secondes.');
    assert.equal(texteRevelation(10, true), 'Au plus près de 10 secondes, sans dépasser.');
    assert.equal(titreRevelation([]), 'Personne ne remporte la manche');
    assert.equal(libelleDepasse(), 'Dépassé');
    assert.equal(libelleRang(1), 'Rang 1');
    assert.equal(consigneRevelation(15), 'Manche suivante, cible 15 secondes.');
    assert.equal(consigneRevelation(null), 'C’était la dernière manche.');
    assert.equal(libelleSuiteRevelation(false), 'Manche suivante');
    assert.equal(libelleSuiteRevelation(true), 'Voir les résultats');
  });

  it('la fin', () => {
    assert.equal(titreFin(['Chloé'], 3), 'Chloé gagne la partie');
    assert.equal(titreFin(['Alice', 'Chloé'], 3), 'Alice et Chloé gagnent la partie');
    assert.equal(titreFin(['Alice', 'Bruno'], 2), 'Égalité parfaite');
    assert.equal(bilanFin(3), '3 manches jouées.');
    assert.equal(libellePiles(0), `aucun «${NBSP}pile${NBSP}»`);
    assert.equal(libellePiles(1), `1 «${NBSP}pile${NBSP}»`);
    assert.equal(libellePiles(2), `2 «${NBSP}pile${NBSP}»`);
  });

  it('les réglages du téléphone', () => {
    assert.equal(
      descriptionSons(),
      `Un claquement au «${NBSP}Stop${NBSP}», une fanfare à la révélation de chaque manche, et une autre à la fin de la partie.`,
    );
    assert.equal(
      descriptionVibrations(),
      `Le téléphone vibre au «${NBSP}Stop${NBSP}» et à la révélation de la manche.`,
    );
  });
});

describe('choix des cibles', () => {
  it('nomme chaque série de cibles', () => {
    assert.equal(libelleSerieDeCibles('habituelles'), 'Habituelles');
    assert.equal(libelleSerieDeCibles('petits'), 'Pour les petits');
  });

  it('rappelle les secondes de la série choisie', () => {
    assert.equal(aideCibles('habituelles'), `Cibles${NBSP}: 10, 15, 20 secondes.`);
    assert.equal(aideCibles('petits'), `Cibles${NBSP}: 6, 8, 10 secondes.`);
  });
});

describe('option « Sans dépasser »', () => {
  it('explique l’option sous la case', () => {
    assert.equal(
      descriptionSansDepasser(),
      `Qui touche «${NBSP}Stop${NBSP}» après la cible ne marque rien dans la manche. Un «${NBSP}pile${NBSP}» compte toujours.`,
    );
  });
});

describe('option « Sans repère »', () => {
  it('explique l’option sous la case', () => {
    assert.equal(
      descriptionSansRepere(),
      `Le chrono reste caché dès «${NBSP}Partir${NBSP}»${NBSP}: tu comptes seul depuis zéro.`,
    );
  });
});

describe('messages de configuration', () => {
  it('explique chaque refus', () => {
    const attendus: Record<CodeErreur, string> = {
      PAS_ASSEZ_DE_JOUEURS: 'Il faut au moins 2 joueurs pour jouer au Chrono à l’aveugle.',
      TROP_DE_JOUEURS: 'Le chrono à l’aveugle se joue à 12 joueurs au plus.',
      PRENOM_VIDE: 'Un joueur n’a pas de prénom.',
      PRENOM_EN_DOUBLE: 'Deux joueurs portent le même prénom.',
      NOMBRE_DE_MANCHES_INVALIDE: 'Choisis 3 ou 5 manches.',
      SERIE_DE_CIBLES_INVALIDE: `Choisis les cibles «${NBSP}Habituelles${NBSP}» ou «${NBSP}Pour les petits${NBSP}».`,
    };
    for (const [code, message] of Object.entries(attendus)) {
      assert.equal(messageConfiguration(code as CodeErreur), message);
    }
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 2 joueurs pour jouer au Chrono à l’aveugle. Ajoute ceux qui manquent.',
    );
  });
});
