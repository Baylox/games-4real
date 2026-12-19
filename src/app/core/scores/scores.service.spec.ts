import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLE_JOUEURS } from '../joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../stockage/stockage';
import { StockageService } from '../stockage/stockage.service';
import { ScoresService } from './scores.service';

describe('ScoresService et les joueurs inscrits', () => {
  let stockage: Stockage;

  beforeEach(() => {
    stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS, ['Léa', 'Tom', 'Zoé']);
    TestBed.configureTestingModule({
      providers: [{ provide: StockageService, useValue: stockage }],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('compte les gains de tous les joueurs inscrits', () => {
    const scores = TestBed.inject(ScoresService);

    scores.ajouter([
      { prenom: 'Léa', points: 2 },
      { prenom: 'Tom', points: 1 },
    ]);

    expect(scores.scores()).toEqual([
      { prenom: 'Léa', points: 2 },
      { prenom: 'Tom', points: 1 },
    ]);
  });

  it('ignore le gain d’un joueur renommé ou retiré pendant la partie', () => {
    const scores = TestBed.inject(ScoresService);
    scores.ajouter([{ prenom: 'Léa', points: 3 }]);
    // Dans « Modifier les joueurs », Léa devient Lou et Zoé s’en va.
    stockage.ecrire(CLE_JOUEURS, ['Lou', 'Tom']);
    scores.renommer('Léa', 'Lou');

    // La partie en cours finit avec ses prénoms d’avant.
    scores.ajouter([
      { prenom: 'Léa', points: 2 },
      { prenom: 'Tom', points: 1 },
      { prenom: 'Zoé', points: 1 },
    ]);

    expect(scores.scores()).toEqual([
      { prenom: 'Lou', points: 3 },
      { prenom: 'Tom', points: 1 },
    ]);
    expect(stockage.lire('scores', [], Array.isArray)).toEqual(scores.scores());
  });
});
