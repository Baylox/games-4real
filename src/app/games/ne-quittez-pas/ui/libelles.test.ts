import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { sontDuMemeCamp } from '../domaine/tirage';
import { verdict } from '../domaine/verdict';
import { BRUNO, CHLOE, DAVID, finir } from '../session/aides-test';
import {
  accusationAttendue,
  aideDeLaCarte,
  aideDuRecit,
  annonceDeLaNuit,
  chapeauFin,
  consigneLecture,
  exempleDePartie,
  libelleApresLAppel,
  libelleApresLecture,
  libelleDuCamp,
  libelleNumeroDAppel,
  messageConfiguration,
  reglesDuJeu,
  signalDeLAccusation,
  texteDuCompte,
  titreFin,
  verdictDuRecit,
} from './libelles';

const simple = (texte: string): string => texte.replaceAll('\u00a0', ' ');
const phrases = (texte: string): string[] =>
  texte.split(/(?<=[.!?])\s+(?=[\p{Lu}«])/u).filter((phrase) => phrase !== '');

describe('les règles de Ne quittez pas', () => {
  const regles = reglesDuJeu();
  const tout = simple(textesDesRegles(regles).join(' '));

  it('se lisent facilement, en six étapes', () => {
    assert.deepEqual(fautesDeLectureFacile(regles), []);
    assert.equal(regles.etapes.length, 6);
  });

  it('expliquent d’emblée que personne n’appelle, et qui est la maison et la bande', () => {
    const essentiel = simple([regles.but, ...regles.etapes].join(' '));
    for (const passage of [
      'personne n’appelle vraiment',
      'la maison (les honnêtes) ou la bande (les voleurs)',
      'que lui seul voit',
      'La maison dit toujours la vérité',
      'Un innocent accusé, et la bande gagne',
    ]) {
      assert.ok(essentiel.includes(passage), passage);
    }
  });

  it('disent tout ce qu’il faut pour jouer et gagner', () => {
    for (const passage of [
      '4 à 8 joueurs',
      'toujours vrai',
      'La maison dit toujours la vérité',
      'La bande peut mentir',
      'vole un tableau',
      'une seule fois',
      'même camp',
      'camps opposés',
      'tire au sort',
      'En cas d’égalité, la personne qui vient de raccrocher choisit, à voix haute',
      'dire vrai, retourner le camp, ou changer les prénoms',
      'Aucun tableau volé',
      'la bande s’échappe',
      'À 4 joueurs',
      'dormeur',
      'répondeur',
      'aucun point',
      'Ne montre jamais l’écran',
      'relire sa carte',
      'aux deux camps',
      'À 5 joueurs : deux voleurs, quatre appels',
      'À 6 joueurs : deux voleurs, cinq appels',
      'À 7 ou 8 joueurs : trois voleurs, trois appels',
    ]) {
      assert.ok(tout.includes(passage), passage);
    }
  });

  it('ne parlent plus de tirage au sort que pour le premier appel', () => {
    assert.equal(tout.split('tire au sort').length - 1, 1);
  });

  it('ponctuent à la française, sans mot en capitales', () => {
    const { intro, etapes } = exempleDePartie();
    for (const texte of [...textesDesRegles(regles), intro, ...etapes]) {
      assert.doesNotMatch(texte, /'| [:;?!»]|« /, texte);
      assert.doesNotMatch(texte, /\p{Lu}{2,}/u, texte);
    }
  });
});

describe('la partie en exemple', () => {
  const { intro, etapes } = exempleDePartie();
  const tout = simple([intro, ...etapes].join(' '));

  it('tient en dix lignes et en phrases courtes', () => {
    assert.ok(etapes.length <= 10);
    for (const phrase of [intro, ...etapes].flatMap(phrases)) {
      assert.ok(phrase.split(/\s+/).length <= 20, phrase);
    }
  });

  it('montre une égalité, tranchée par celui qui vient de raccrocher', () => {
    assert.ok(tout.includes('à égalité. Karim vient de raccrocher : il choisit Julie.'));
  });

  it('suit les vraies règles : tuyaux, vol et vainqueur', () => {
    const [helene, paul, karim, julie, sophie] = [0, 1, 2, 3, 4];
    const voleurs = [karim, sophie];
    assert.ok(tout.includes('Hélène et Sophie, camps opposés'));
    assert.equal(sontDuMemeCamp(voleurs, [helene, sophie]), false);
    assert.ok(tout.includes('Paul et Julie sont du même camp'));
    assert.equal(sontDuMemeCamp(voleurs, [paul, julie]), true);
    assert.ok(tout.includes('Paul et Sophie, même camp'));
    assert.equal(sontDuMemeCamp(voleurs, [paul, sophie]), false, 'Karim ment');
    assert.ok(tout.includes('Karim et Sophie, même camp'));
    assert.equal(verdict(voleurs, [paul, karim, julie, helene], [karim]).vainqueur, 'maison');
    assert.ok(tout.includes('Paul et Karim, camps opposés'));
    assert.equal(sontDuMemeCamp(voleurs, [paul, karim]), false);
    assert.ok(tout.includes('Accusez une personne : Paul, Karim, Julie ou Hélène'));
    assert.ok(tout.includes('la maison gagne'));
  });
});

describe('la carte', () => {
  it('tient en quelques mots, autant pour un voleur que pour la maison', () => {
    assert.equal(libelleDuCamp(true), 'La bande');
    assert.equal(libelleDuCamp(false), 'La maison');
    const bande = aideDeLaCarte(true);
    const maison = aideDeLaCarte(false);
    assert.equal(
      simple(bande),
      'Tu as le droit de mentir. Conseil : essaie de décrocher, toi aussi.',
    );
    assert.equal(
      simple(maison),
      'Dis toujours la vérité. Conseil : méfie-toi de qui veut décrocher.',
    );
    assert.ok(Math.abs(bande.length - maison.length) <= 5);
    assert.equal(consigneLecture('maintenir', false), 'Maintiens ici pour lire ta carte');
    assert.equal(consigneLecture('maintenir', true), 'Relâche pour cacher ta carte');
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour lire ta carte');
    assert.equal(consigneLecture('toucher', true), 'Touche encore pour cacher ta carte');
    assert.equal(libelleApresLecture(true), 'Commencer la nuit');
    assert.equal(libelleApresLecture(false), 'Joueur suivant');
  });
});

describe('la nuit', () => {
  it('s’annonce selon la tablée, dormeur compris', () => {
    const cinq = annonceDeLaNuit(5, 4).map(simple);
    assert.ok(cinq.includes('Deux voleurs se cachent parmi vous.'), cinq.join(' '));
    assert.ok(cinq.some((ligne) => ligne.includes('quatre fois')));
    assert.equal(
      cinq.some((ligne) => ligne.includes('dormeur')),
      false,
    );
    assert.ok(
      annonceDeLaNuit(5, 3).some((ligne) => ligne.includes('trois fois')),
      'une partie commencée avec trois appels',
    );
    assert.ok(annonceDeLaNuit(4, 3).some((ligne) => ligne.includes('dormeur')));
    assert.ok(annonceDeLaNuit(7, 3)[0].startsWith('Trois voleurs'));
    for (const nombre of [4, 5, 6, 7, 8]) {
      assert.ok(annonceDeLaNuit(nombre, 5).length <= 5);
      for (const phrase of annonceDeLaNuit(nombre, 5).flatMap(phrases)) {
        assert.ok(phrase.split(/\s+/).length <= 14, phrase);
      }
    }
  });

  it('numérote les appels', () => {
    assert.equal(libelleNumeroDAppel(1, 3), 'Appel 1 sur 3');
    assert.equal(libelleApresLAppel(1, 3), 'Appel suivant');
    assert.equal(libelleApresLAppel(3, 3), 'Qui a gagné\u00a0?');
  });

  it('compte les tableaux à l’aube, et dit combien de personnes accuser', () => {
    assert.equal(texteDuCompte(0), 'Aucun tableau n’a disparu.');
    assert.equal(texteDuCompte(1), 'Un tableau a disparu.');
    assert.equal(texteDuCompte(2), 'Deux tableaux ont disparu.');
    assert.equal(texteDuCompte(3), 'Trois tableaux ont disparu.');
    assert.deepEqual(accusationAttendue(1), {
      debut: 'Accusez une personne\u00a0:',
      liaison: 'ou',
    });
    assert.deepEqual(accusationAttendue(2), {
      debut: 'Accusez deux personnes parmi',
      liaison: 'et',
    });
    assert.ok(signalDeLAccusation(1).endsWith('chacun pointe une personne.'));
    assert.ok(signalDeLAccusation(2).endsWith('chacun pointe deux personnes, une par main.'));
  });

  it('aide à raconter, dans une phrase aussi longue et bâtie pareil pour les deux camps', () => {
    const [voleur, maison] = [aideDuRecit(true), aideDuRecit(false)];
    assert.equal(voleur, 'Dis vrai, retourne le camp, ou change les prénoms.');
    assert.equal(maison, 'Dis vrai, répète le tuyau, et ne change aucun mot.');
    assert.equal(voleur.length, maison.length);
    const virgules = (phrase: string): number => phrase.split(',').length;
    assert.equal(virgules(voleur), virgules(maison));
  });
});

describe('la fin', () => {
  it('donne le vainqueur et la raison', () => {
    assert.equal(titreFin('maison'), 'La maison gagne');
    assert.equal(titreFin('bande'), 'La bande gagne');
    for (const raison of [
      'aucun-vol',
      'tout-vole',
      'demasques',
      'innocent-accuse',
      'egalite',
    ] as const) {
      assert.match(chapeauFin(raison, 1), /^\p{Lu}.*\.$/u);
    }
    assert.equal(chapeauFin('demasques', 1), 'La table a trouvé le voleur.');
    assert.equal(chapeauFin('demasques', 2), 'La table a trouvé les deux voleurs.');
  });

  it('compare chaque récit au vrai tuyau', () => {
    const [{ tuyau }] = finir([BRUNO, CHLOE, DAVID], [BRUNO]).appels;
    const faux = { ...tuyau, memeCamp: !tuyau.memeCamp };
    assert.equal(verdictDuRecit(tuyau, tuyau, false), 'C’était vrai.');
    assert.equal(verdictDuRecit(tuyau, faux, true), 'C’était faux.');
    assert.equal(verdictDuRecit(tuyau, faux, false), 'C’était une erreur.');
  });
});

it('les messages de la configuration nomment le jeu et ses bornes', () => {
  assert.ok(messageConfiguration('PAS_ASSEZ_DE_JOUEURS').includes('au moins 4 joueurs'));
  assert.ok(messageConfiguration('TROP_DE_JOUEURS').includes('8 joueurs au plus'));
});
