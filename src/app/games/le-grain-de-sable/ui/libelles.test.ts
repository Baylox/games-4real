import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import * as libelles from './libelles';
import {
  detailDesEssais,
  exempleDePartie,
  formaterEcart,
  formaterTemps,
  messageConfiguration,
  messageJoueursManquants,
  nomDuGrain,
  reglesDuJeu,
  texteBilan,
  texteFin,
  texteRole,
  titreBilan,
  titreFin,
} from './libelles';
import type { LigneAffichee, MancheAffichee } from './vue-partie';

/** Les espaces insécables se lisent comme des espaces. */
const lisible = (texte: string): string => texte.replace(/\u00a0/g, ' ');

describe('les règles de Le grain de sable', () => {
  const regles = reglesDuJeu();
  const texte = textesDesRegles(regles)
    .join('\n')
    .replace(/\u00a0/g, ' ');

  it('commencent par le but du jeu, en une phrase', () => {
    assert.equal(
      regles.but.replace(/\u00a0/g, ' '),
      'Démasquez le saboteur : il rate exprès son chrono, et il ment.',
    );
  });

  it('se lisent facilement : peu d’étapes, des phrases courtes', () => {
    assert.deepEqual(fautesDeLectureFacile(regles), []);
  });

  it('n’oublient rien de ce qui change le jeu', () => {
    for (const morceau of [
      'Un seul joueur sabote, toute la partie',
      'touche « Partir »',
      'se cache après 3 secondes',
      'Compte dans ta tête',
      'au plus près de la cible',
      'lis ton écart, en secret',
      'sans les prénoms',
      'On a le droit de mentir',
      '2 secondes ou plus',
      'deux manches sur trois',
      'votez en secret',
      'Sinon, la table gagne',
      'De 4 à 10 joueurs présents',
      'Les joueurs en pause ne jouent pas',
      '8, 12 puis 16 secondes',
      'lis la question à voix haute',
      'La table en débat pendant ton essai',
      'le droit de te déconcentrer',
      'dire un nombre, compter à voix haute, regarder une montre',
      'montrer ou annoncer son écart avant la liste',
      'Tourne l’écran vers toi',
      'arrondi à la demi-seconde',
      '3 s au plus',
      'jusqu’à 3 secondes après la cible',
      'tôt, tard ou jamais',
      'deviner ton écart à la durée',
      'note les annonces, puis compare',
      'personne n’avoue',
      'dire la vérité l’aide presque toujours',
      'Une manche sans grain de sable est propre',
      'Deux manches propres : la table gagne aussitôt',
      'strictement plus de voix que tout autre joueur',
      'À égalité, il s’échappe',
      'Seuls comptent les grains qu’il a posés lui-même',
      'page rechargée, écran quitté, téléphone verrouillé',
      'il recommence',
      'il garde son écart',
    ]) {
      assert.ok(texte.includes(morceau), morceau);
    }
  });

  it('ne parlent ni de points ni de classement', () => {
    assert.doesNotMatch(texte, /points?\b|classement/);
  });

  it('respectent la typographie française', () => {
    for (const ligne of textesDesRegles(regles)) {
      assert.doesNotMatch(ligne, /['"]/, ligne);
      assert.doesNotMatch(ligne, /[^\u00a0][:;?!»]/, ligne);
    }
  });
});

describe('l’essai', () => {
  it('dit tout avant le départ, l’écran tourné vers soi', () => {
    const consigne = lisible(libelles.consigneEssai(8));
    assert.match(consigne, /tourné vers toi/);
    assert.match(consigne, /3 secondes/);
    assert.match(consigne, /à 8 secondes/);
    assert.match(consigne, /Ton écart s’affiche un peu plus tard/);
  });

  it('ne donne rien à lire pendant que le temps court : « Noté » après « Stop », c’est tout', () => {
    assert.equal(libelles.confirmationStop(), 'Noté');
    assert.equal('consigneChrono' in libelles, false);
  });
});

describe('le temps du chrono, tant qu’il se voit', () => {
  it('s’affiche au centième, avec une virgule', () => {
    assert.equal(formaterTemps(0), '0,00\u00a0s');
    assert.equal(formaterTemps(8), '0,08\u00a0s');
    assert.equal(formaterTemps(262), '2,62\u00a0s');
  });
});

describe('l’exemple', () => {
  it('raconte une partie dont chaque chiffre se tient', () => {
    const { etapes } = exempleDePartie();
    const texte = lisible(etapes.join('\n'));

    assert.match(texte, /0,5 s, 0,5 s, 1 s, 1 s, 3 s/);
    assert.match(texte, /deux fois sur la liste, trois joueurs le réclament/);
    assert.match(texte, /2 voix contre 3/);
    assert.ok(etapes.length <= 10);
  });
});

describe('un écart', () => {
  it('se lit en secondes, à la demie près', () => {
    assert.deepEqual([0, 1, 2, 5, 6].map(formaterEcart).map(lisible), [
      '0 s',
      '0,5 s',
      '1 s',
      '2,5 s',
      '3 s',
    ]);
  });
});

describe('le rôle', () => {
  it('se lit sans accorder au genre, en deux textes de même longueur ou presque', () => {
    const [table, sabotage] = [texteRole(false), texteRole(true)];

    assert.equal(table, 'Tu joues avec la table');
    assert.equal(sabotage, 'Tu sabotes la partie');
    assert.ok(Math.abs(table.length - sabotage.length) <= 2);
  });

  it('rappelle les deux missions à tout le monde, sans trahir celle du lecteur', () => {
    const rappel = lisible(libelles.rappelDesMissions());

    assert.match(rappel, /Avec la table/);
    assert.match(rappel, /Qui sabote/);
    assert.match(rappel, /2 secondes/);
  });
});

const ligne = (ecart: number, nombre: number, reclame: number): LigneAffichee => ({
  ecart,
  nombre,
  joueurs: Array.from({ length: reclame }, (_, id) => ({ id, prenom: `J${id}`, teinte: 'or' })),
});

const manche = (surcharge: Partial<MancheAffichee>): MancheAffichee => ({
  numero: 1,
  cible: 8,
  propre: false,
  grains: 1,
  lignes: [],
  ...surcharge,
});

describe('le bilan d’une manche', () => {
  it('annonce une manche propre et ce qu’elle change', () => {
    const propre = manche({ propre: true, grains: 0 });

    assert.equal(titreBilan(propre), 'Manche propre');
    assert.match(lisible(texteBilan(propre, 'manche')), /Encore une manche propre/);
    assert.match(lisible(texteBilan(propre, 'debat')), /Au débat/);
    assert.match(lisible(texteBilan(propre, 'fin')), /la table a gagné/);
  });

  it('compte les grains de sable, et dit si quelqu’un ment', () => {
    const mensonge = manche({ lignes: [ligne(1, 2, 3), ligne(6, 1, 0)] });
    const accord = manche({ grains: 2, lignes: [ligne(1, 2, 2), ligne(4, 2, 2)] });

    assert.equal(lisible(titreBilan(mensonge)), '1 grain de sable');
    assert.match(texteBilan(mensonge, 'manche'), /Quelqu’un ment/);
    assert.equal(lisible(titreBilan(accord)), '2 grains de sable');
    assert.match(texteBilan(accord, 'manche'), /Les annonces collent à la liste/);
  });

  it('dit pour chaque écart combien l’ont fait et combien le réclament', () => {
    const { detailDeLaLigne } = libelles;

    assert.equal(lisible(detailDeLaLigne(ligne(1, 2, 3))), '2 sur la liste, 3 annoncés');
    assert.equal(lisible(detailDeLaLigne(ligne(1, 2, 1))), '2 sur la liste, 1 annoncé');
    assert.equal(lisible(detailDeLaLigne(ligne(6, 1, 0))), '1 sur la liste, personne ne l’avoue');
    assert.equal(lisible(detailDeLaLigne(ligne(6, 2, 2))), '2 sur la liste, 2 annoncés');
  });
});

describe('la fin', () => {
  it('nomme le vainqueur', () => {
    assert.equal(titreFin('echappe', 'Chloé'), 'Chloé s’échappe et gagne');
    for (const issue of ['demasque', 'rate', 'propre'] as const) {
      assert.equal(titreFin(issue, 'Chloé'), 'La table gagne');
    }
  });

  it('explique pourquoi, sans accorder au genre', () => {
    assert.equal(
      lisible(texteFin('echappe', 'Chloé', 2, 2)),
      'Chloé sabotait la partie : 2 grains de sable posés, et 2 voix ne suffisent pas.',
    );
    assert.equal(
      lisible(texteFin('echappe', 'Chloé', 2, 0)),
      'Chloé sabotait la partie : 2 grains de sable posés, et aucune voix.',
    );
    assert.equal(
      lisible(texteFin('demasque', 'Chloé', 2, 4)),
      'Chloé sabotait la partie : 4 voix, plus que tout autre joueur.',
    );
    assert.equal(
      lisible(texteFin('rate', 'Chloé', 1, 0)),
      'Chloé sabotait la partie, mais n’a posé qu’un grain de sable sur les 2 qu’il fallait.',
    );
    assert.equal(
      lisible(texteFin('rate', 'Chloé', 0, 0)),
      'Chloé sabotait la partie, mais n’a posé aucun grain de sable.',
    );
    assert.match(lisible(texteFin('propre', 'Chloé', 0, 0)), /^Deux manches propres : Chloé/);
  });

  it('donne les vrais écarts, et ce qui a été annoncé quand c’était faux', () => {
    assert.equal(
      lisible(
        detailDesEssais([
          { ecart: 6, annonce: 1 },
          { ecart: 1, annonce: 1 },
          { ecart: 0, annonce: null },
        ]),
      ),
      '3 s (annoncé 0,5 s) · 0,5 s · 0 s',
    );
  });
});

describe('les messages de configuration', () => {
  it('disent combien de joueurs il faut', () => {
    assert.match(messageConfiguration('PAS_ASSEZ_DE_JOUEURS'), /au moins 4 joueurs/);
    assert.match(messageConfiguration('TROP_DE_JOUEURS'), /10 joueurs au plus/);
    assert.match(messageJoueursManquants(), /Ajoute ceux qui manquent/);
  });
});

describe('le nom d’un grain de sable', () => {
  it('s’accorde en nombre', () => {
    assert.deepEqual([1, 2].map(nomDuGrain).map(lisible), [
      '1 grain de sable',
      '2 grains de sable',
    ]);
  });
});
