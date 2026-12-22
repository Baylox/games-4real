import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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

const regles = (): string => lisible(reglesDuJeu().join('\n'));

describe('les règles affichées', () => {
  it('commencent par le but des deux camps', () => {
    assert.equal(
      lisible(reglesDuJeu()[0]),
      'Chacun arrête en secret un chrono caché, au plus près de la cible. Un saboteur doit le rater exprès dans deux manches sur trois, sans se faire démasquer.',
    );
  });

  it('donnent les nombres du jeu : joueurs, cibles, chrono visible, grain de sable', () => {
    assert.match(regles(), /De 4 à 10 joueurs présents/);
    assert.match(regles(), /8, 12 puis 16 secondes/);
    assert.match(regles(), /s’affiche 3 secondes, puis se cache/);
    assert.match(regles(), /arrondi à la demi-seconde/);
    assert.match(regles(), /2 secondes ou plus/);
  });

  it('disent que l’essai dure pareil pour tous, et ce qu’il est interdit de faire', () => {
    assert.match(regles(), /jusqu’à 3 secondes après la cible/);
    assert.match(regles(), /dire un nombre, compter à voix haute, regarder une montre/);
    assert.match(regles(), /annoncer son écart avant la liste/);
  });

  it('expliquent les annonces, la manche propre et le vote', () => {
    assert.match(regles(), /sans les prénoms/);
    assert.match(regles(), /Tout le monde a le droit de mentir/);
    assert.match(regles(), /Deux manches propres, et la table gagne aussitôt/);
    assert.match(regles(), /strictement plus de voix que tout autre/);
    assert.match(regles(), /À égalité, il s’échappe/);
  });

  it('font tourner l’écran vers soi : le toucher ne doit pas se voir', () => {
    assert.match(regles(), /Tourne l’écran vers toi/);
    assert.match(libelles.consigneEssai(8), /tourné vers toi/);
  });

  it('ne parlent ni de points ni de classement', () => {
    assert.doesNotMatch(regles(), /points?\b|classement/);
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
