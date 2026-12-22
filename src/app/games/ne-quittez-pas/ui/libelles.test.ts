import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { sontDuMemeCamp } from '../domaine/tirage';
import { verdict } from '../domaine/verdict';
import { BRUNO, CHLOE, finir } from '../session/aides-test';
import {
  aideDeLaCarte,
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
  texteDeLAccusation,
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

  it('se lisent facilement, en cinq étapes', () => {
    assert.deepEqual(fautesDeLectureFacile(regles), []);
    assert.equal(regles.etapes.length, 5);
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
      'Aucun tableau volé',
      'la bande s’échappe',
      'À 4 joueurs',
      'dormeur',
      'répondeur',
      'aucun point',
      'Ne montre jamais l’écran',
      'relire sa carte',
      'aux deux camps',
      'À 5 joueurs : deux voleurs, trois appels',
      'À 6 joueurs : deux voleurs, quatre appels',
      'À 7 ou 8 joueurs : trois voleurs, trois appels',
    ]) {
      assert.ok(tout.includes(passage), passage);
    }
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
    assert.equal(verdict(voleurs, [paul, karim, julie], [karim]).vainqueur, 'maison');
    assert.ok(tout.includes('la maison gagne'));
  });
});

describe('la carte', () => {
  it('tient en quelques mots, autant pour un voleur que pour la maison', () => {
    assert.equal(libelleDuCamp(true), 'La bande');
    assert.equal(libelleDuCamp(false), 'La maison');
    assert.equal(aideDeLaCarte(true), 'Tu as le droit de mentir.');
    assert.equal(aideDeLaCarte(false), 'Dis toujours la vérité.');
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
    const cinq = annonceDeLaNuit(5).map(simple);
    assert.ok(cinq.includes('Deux voleurs se cachent parmi vous.'), cinq.join(' '));
    assert.ok(cinq.some((ligne) => ligne.includes('trois fois')));
    assert.equal(
      cinq.some((ligne) => ligne.includes('dormeur')),
      false,
    );
    assert.ok(annonceDeLaNuit(4).some((ligne) => ligne.includes('dormeur')));
    assert.ok(annonceDeLaNuit(7)[0].startsWith('Trois voleurs'));
    for (const nombre of [4, 5, 6, 7, 8]) {
      assert.ok(annonceDeLaNuit(nombre).length <= 5);
      for (const phrase of annonceDeLaNuit(nombre).flatMap(phrases)) {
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
    assert.ok(texteDeLAccusation(1).startsWith('Il y a un voleur parmi'));
    assert.ok(texteDeLAccusation(2).startsWith('Il y a deux voleurs parmi'));
    assert.ok(texteDeLAccusation(2).includes('deux personnes, une par main'));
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
    const [{ tuyau }] = finir([BRUNO, CHLOE], [BRUNO]).appels;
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
