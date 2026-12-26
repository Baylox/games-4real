import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_DEJA_VUS_NUIT } from './cles';
import { lireDejaVus, retenir } from './deja-vus';
import type { Fiche, Listes } from './types';

const fiche = (n: number, jeu = `Jeu ${n}`): Fiche => ({
  questions: [`Question ${n}a`, `Question ${n}b`, `Réaction ${n}`],
  jeu: { question: 0, texte: jeu },
});

const TOUT: Listes = {
  questions: [
    'Question 1a',
    'Question 1b',
    'Question 2a',
    'Question 2b',
    'Question 3a',
    'Question 3b',
  ],
  reactions: ['Réaction 1', 'Réaction 2', 'Réaction 3'],
  jeux: ['Jeu 1', 'Jeu 2', 'Jeu 3'],
};

describe('ce que retient l’appareil après une partie', () => {
  it('garde les deux questions, la réaction et le jeu de chaque fiche, chacun à sa place', () => {
    const stockage = creerStockageEnMemoire();
    retenir(stockage, TOUT, [fiche(1), fiche(2)]);
    assert.deepEqual(lireDejaVus(stockage), {
      questions: ['Question 1a', 'Question 1b', 'Question 2a', 'Question 2b'],
      reactions: ['Réaction 1', 'Réaction 2'],
      jeux: ['Jeu 1', 'Jeu 2'],
    });
  });

  it('cumule questions, réactions et jeux d’une partie à l’autre', () => {
    const stockage = creerStockageEnMemoire();
    retenir(stockage, TOUT, [fiche(1)]);
    retenir(stockage, TOUT, [fiche(2)]);
    assert.deepEqual(lireDejaVus(stockage), {
      questions: ['Question 1a', 'Question 1b', 'Question 2a', 'Question 2b'],
      reactions: ['Réaction 1', 'Réaction 2'],
      jeux: ['Jeu 1', 'Jeu 2'],
    });
  });

  it('ne retient qu’une fois un texte présent deux fois quand la liste repart de zéro', () => {
    const stockage = creerStockageEnMemoire();
    const courte: Listes = {
      questions: ['Question 1a'],
      reactions: ['Réaction 1'],
      jeux: ['Jeu 1'],
    };
    retenir(stockage, courte, [fiche(1), fiche(1)]);
    assert.deepEqual(lireDejaVus(stockage), {
      questions: ['Question 1a', 'Question 1b'],
      reactions: ['Réaction 1'],
      jeux: ['Jeu 1'],
    });
  });

  it('repart de la dernière partie, liste par liste, une fois cette liste passée', () => {
    const stockage = creerStockageEnMemoire();
    retenir(stockage, TOUT, [fiche(1), fiche(2)]);
    const jeuxSeuls: Listes = {
      questions: [...TOUT.questions, 'Question 4a'],
      reactions: [...TOUT.reactions, 'Réaction 4'],
      jeux: ['Jeu 1', 'Jeu 2'],
    };
    retenir(stockage, jeuxSeuls, [fiche(3)]);
    assert.deepEqual(lireDejaVus(stockage), {
      questions: [
        'Question 1a',
        'Question 1b',
        'Question 2a',
        'Question 2b',
        'Question 3a',
        'Question 3b',
      ],
      reactions: ['Réaction 1', 'Réaction 2', 'Réaction 3'],
      jeux: ['Jeu 3'],
    });
  });
});

describe('une valeur enregistrée abîmée', () => {
  const bonnes = { questions: ['Q'], reactions: ['R'], jeux: ['J'] };
  const vide = { questions: [], reactions: [], jeux: [] };

  it('est lue comme vide si reactions ou jeux n’est pas une liste de textes', () => {
    for (const abime of [
      { ...bonnes, reactions: 'R' },
      { ...bonnes, reactions: [1] },
      { ...bonnes, jeux: 'J' },
      { ...bonnes, jeux: ['J', null] },
      { questions: ['Q'], jeux: ['J'] },
      { questions: ['Q'], reactions: ['R'] },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_DEJA_VUS_NUIT, abime);
      assert.deepEqual(lireDejaVus(stockage), vide);
    }
  });

  it('est relue telle quelle quand les trois listes sont bonnes', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_DEJA_VUS_NUIT, bonnes);
    assert.deepEqual(lireDejaVus(stockage), bonnes);
  });
});
