import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  aideDeLaCarte,
  chapeauFin,
  consigneLecture,
  exempleDePartie,
  introDeLAlibi,
  libelleApresLecture,
  libelleApresVote,
  messageConfiguration,
  reglesDuJeu,
  texteDesSoupcons,
  texteDuCamp,
  titreFin,
} from './libelles';

const phrases = (texte: string): string[] =>
  texte.split(/(?<=[.!?])\s+(?=[\p{Lu}«])/u).filter((phrase) => phrase !== '');

describe('la lecture facile', () => {
  const textes = [...reglesDuJeu(), exempleDePartie().intro, ...exempleDePartie().etapes];

  it('garde des phrases courtes dans les règles et l’exemple', () => {
    for (const phrase of textes.flatMap(phrases)) {
      assert.ok(phrase.split(/\s+/).length <= 18, phrase);
    }
  });

  it('n’écrit aucun mot en capitales', () => {
    for (const texte of textes) {
      assert.doesNotMatch(texte, /\p{Lu}{2,}/u, texte);
    }
  });

  it('ponctue à la française', () => {
    for (const texte of textes) {
      assert.doesNotMatch(texte, /'| [:;?!»]|« /, texte);
    }
  });
});

describe('les règles des Complices', () => {
  const regles = reglesDuJeu().join(' ').replaceAll('\u00a0', ' ');

  it('disent tout ce qu’il faut pour jouer et gagner', () => {
    for (const passage of [
      '4 à 10',
      'le même alibi',
      'ne savent pas qui est l’autre',
      'deux questions',
      'le droit de mentir',
      'deux prénoms',
      'son prénom et celui de l’autre',
      'deux innocents',
      'trois à partir de 7',
      'aucun point',
    ]) {
      assert.ok(regles.includes(passage), passage);
    }
  });
});

describe('la carte', () => {
  it('tient en quelques mots, autant pour un complice que pour un innocent', () => {
    assert.equal(texteDuCamp(true), 'Complice');
    assert.equal(texteDuCamp(false), 'Innocent');
    assert.equal(introDeLAlibi(true), 'Vous étiez');
    assert.equal(introDeLAlibi(false), 'Tu étais');
    assert.equal(aideDeLaCarte(true), 'Trouve l’autre complice.');
    assert.equal(aideDeLaCarte(false), 'Tu as le droit de mentir.');
  });

  it('se lit selon le mode choisi sur le téléphone', () => {
    assert.equal(consigneLecture('maintenir', false), 'Maintiens ici pour lire ta carte');
    assert.equal(consigneLecture('maintenir', true), 'Relâche pour cacher ta carte');
    assert.equal(consigneLecture('toucher', false), 'Touche ici pour lire ta carte');
    assert.equal(consigneLecture('toucher', true), 'Touche encore pour cacher ta carte');
  });
});

describe('les boutons', () => {
  it('annoncent la suite sans rien trahir', () => {
    assert.equal(libelleApresLecture(false), 'Joueur suivant');
    assert.equal(libelleApresLecture(true), 'Première question');
    assert.equal(libelleApresVote(false), 'Joueur suivant');
    assert.equal(libelleApresVote(true), 'Finir le vote');
  });
});

describe('la fin', () => {
  it('nomme le camp vainqueur', () => {
    assert.equal(titreFin('complices'), 'Les complices gagnent');
    assert.equal(titreFin('innocents'), 'Les innocents gagnent');
  });

  it('dit pourquoi, en une ou deux phrases courtes', () => {
    const fin = (
      vainqueur: 'complices' | 'innocents',
      seSontTrouves: boolean,
      temoins: number,
      requis = 2,
    ): string => chapeauFin({ vainqueur, seSontTrouves, temoins, requis });

    assert.equal(fin('complices', true, 0), 'Ils se sont trouvés. Personne ne les a démasqués.');
    assert.equal(
      fin('complices', true, 1),
      'Ils se sont trouvés. Un seul innocent les a démasqués, il en fallait 2.',
    );
    assert.equal(
      fin('complices', true, 2, 3),
      'Ils se sont trouvés. Seuls 2 innocents les ont démasqués, il en fallait 3.',
    );
    assert.equal(fin('innocents', false, 0), 'Les complices ne se sont pas trouvés.');
    assert.equal(fin('innocents', false, 1), 'Les complices ne se sont pas trouvés.');
    assert.equal(
      fin('innocents', false, 2),
      'Les complices ne se sont pas trouvés. En plus, 2 innocents les ont démasqués.',
    );
    assert.equal(
      fin('innocents', true, 3),
      'Les complices se sont trouvés. Mais 3 innocents les ont démasqués.',
    );
  });

  it('compte ceux qui ont cru au bluff', () => {
    assert.equal(texteDesSoupcons(1), 'Un innocent y a cru.');
    assert.equal(texteDesSoupcons(3), '3 innocents y ont cru.');
  });
});

describe('les messages de configuration', () => {
  it('disent combien il faut être', () => {
    assert.equal(
      messageConfiguration('PAS_ASSEZ_DE_JOUEURS'),
      'Il faut au moins 4 joueurs pour jouer aux Complices.',
    );
    assert.equal(
      messageConfiguration('TROP_DE_JOUEURS'),
      'Les complices se jouent à 10 joueurs au plus.',
    );
  });
});
