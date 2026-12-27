import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { JoueurDePartie, PartieJouee } from './historique';
import { PARTIES_POUR_LES_TITRES, titresDeLaSoiree, type Titre } from './titres';

type Ligne = readonly [prenom: string, role: string, tourElimination?: number];

function partie(vainqueur: string, lignes: readonly Ligne[], jeu = 'intrus'): PartieJouee {
  return {
    jeu,
    vainqueur,
    joueurs: lignes.map(
      ([prenom, role, tour]): JoueurDePartie => ({ prenom, role, tourElimination: tour ?? null }),
    ),
  };
}

/** L’intrus Bruno gagne : Alice, civile, sort au premier vote. */
const BRUNO_GAGNE = partie('intrus', [
  ['Alice', 'civil', 1],
  ['Bruno', 'intrus'],
  ['Chloé', 'civil'],
]);

/** L’intruse Chloé est démasquée au premier vote. */
const CHLOE_DEMASQUEE = partie('civils', [
  ['Alice', 'civil'],
  ['Bruno', 'civil'],
  ['Chloé', 'intrus', 1],
]);

const titre = (titres: readonly Titre[], id: Titre['id']): Titre | undefined =>
  titres.find((candidat) => candidat.id === id);

describe('titresDeLaSoiree', () => {
  it('ne décerne aucun titre avant trois parties jouées', () => {
    assert.equal(PARTIES_POUR_LES_TITRES, 3);
    assert.deepEqual(titresDeLaSoiree([]), []);
    assert.deepEqual(titresDeLaSoiree([BRUNO_GAGNE, CHLOE_DEMASQUEE]), []);
  });

  it('décerne les quatre titres, dans l’ordre, à partir de trois parties', () => {
    const titres = titresDeLaSoiree([BRUNO_GAGNE, BRUNO_GAGNE, CHLOE_DEMASQUEE]);
    assert.deepEqual(titres, [
      { id: 'meilleur-menteur', laureats: ['Bruno'], compte: 2 },
      { id: 'demasque-le-plus-vite', laureats: ['Chloé'], compte: 1 },
      { id: 'bouc-emissaire', laureats: ['Alice'], compte: 2 },
      { id: 'increvable', laureats: ['Bruno'], compte: 3 },
    ]);
  });

  it('ne compte comme victoire de menteur que celle d’un intrus dans une partie gagnée par les intrus', () => {
    const titres = titresDeLaSoiree([
      CHLOE_DEMASQUEE,
      CHLOE_DEMASQUEE,
      // Le joueur sans mot gagne seul : l’intrus David n’a pas gagné.
      partie('sans-mot', [
        ['Alice', 'civil'],
        ['David', 'intrus'],
        ['Emma', 'sans-mot', 1],
      ]),
    ]);
    assert.equal(titre(titres, 'meilleur-menteur'), undefined);
  });

  it('compte la victoire d’un intrus éliminé qui a deviné le mot', () => {
    const devine = partie('intrus', [
      ['Alice', 'civil'],
      ['Bruno', 'intrus', 1],
      ['Chloé', 'civil'],
    ]);
    const titres = titresDeLaSoiree([devine, devine, devine]);
    assert.deepEqual(titre(titres, 'meilleur-menteur'), {
      id: 'meilleur-menteur',
      laureats: ['Bruno'],
      compte: 3,
    });
    assert.deepEqual(titre(titres, 'demasque-le-plus-vite')?.laureats, ['Bruno']);
  });

  it('ne compte « démasqué le plus vite » que pour un intrus sorti au premier vote', () => {
    const tardif = partie('civils', [
      ['Alice', 'civil', 1],
      ['Bruno', 'intrus', 2],
      ['Chloé', 'civil'],
      ['David', 'sans-mot', 1],
    ]);
    const titres = titresDeLaSoiree([tardif, tardif, tardif]);
    assert.equal(titre(titres, 'demasque-le-plus-vite'), undefined);
  });

  it('ne compte comme bouc émissaire que les civils, ni le dindon ni le joueur sans mot', () => {
    const sansCivilElimine = partie('civils', [
      ['Alice', 'civil'],
      ['Bruno', 'intrus', 2],
      ['Chloé', 'dindon', 1],
      ['David', 'sans-mot', 3],
    ]);
    const titres = titresDeLaSoiree([sansCivilElimine, sansCivilElimine, sansCivilElimine]);
    assert.equal(titre(titres, 'bouc-emissaire'), undefined);
  });

  it('cite tous les ex æquo, par ordre alphabétique', () => {
    const brunoDemasque = partie('civils', [
      ['Alice', 'civil'],
      ['Bruno', 'intrus', 1],
      ['Chloé', 'civil'],
    ]);
    const titres = titresDeLaSoiree([BRUNO_GAGNE, CHLOE_DEMASQUEE, brunoDemasque]);
    assert.deepEqual(titre(titres, 'increvable'), {
      id: 'increvable',
      laureats: ['Alice', 'Bruno', 'Chloé'],
      compte: 2,
    });
    assert.deepEqual(titre(titres, 'demasque-le-plus-vite')?.laureats, ['Bruno', 'Chloé']);
  });

  it('trie les ex æquo selon l’alphabet français, pas selon le point de code', () => {
    // Zoé arrive avant Élodie dans la partie : ni l’ordre d’arrivée ni `.sort()` ne conviennent.
    const toutLeMondeRestes = partie('civils', [
      ['Zoé', 'civil'],
      ['Élodie', 'civil'],
      ['Alice', 'civil'],
    ]);
    const titres = titresDeLaSoiree([toutLeMondeRestes, toutLeMondeRestes, toutLeMondeRestes]);
    assert.deepEqual(titre(titres, 'increvable')?.laureats, ['Alice', 'Élodie', 'Zoé']);
  });

  it('n’affiche pas un titre sans lauréat', () => {
    const toutLeMondeSort = partie('civils', [
      ['Alice', 'intrus', 2],
      ['Bruno', 'sans-mot', 1],
    ]);
    assert.deepEqual(titresDeLaSoiree([toutLeMondeSort, toutLeMondeSort, toutLeMondeSort]), []);
  });

  it('reconnaît un joueur d’une partie à l’autre sans tenir compte de la casse', () => {
    const enMajuscules = partie('intrus', [
      ['ALICE', 'civil', 1],
      ['BRUNO', 'intrus'],
    ]);
    const titres = titresDeLaSoiree([BRUNO_GAGNE, enMajuscules, BRUNO_GAGNE]);
    assert.deepEqual(titre(titres, 'meilleur-menteur'), {
      id: 'meilleur-menteur',
      laureats: ['Bruno'],
      compte: 3,
    });
  });

  it('ne tient compte que des parties de L’intrus, pour le seuil comme pour les titres', () => {
    const autreJeu = partie('intrus', [['Zoé', 'intrus']], 'autre-jeu');
    assert.deepEqual(titresDeLaSoiree([BRUNO_GAGNE, BRUNO_GAGNE, autreJeu]), []);
    const titres = titresDeLaSoiree([BRUNO_GAGNE, BRUNO_GAGNE, autreJeu, BRUNO_GAGNE]);
    assert.deepEqual(titre(titres, 'meilleur-menteur')?.laureats, ['Bruno']);
  });
});
