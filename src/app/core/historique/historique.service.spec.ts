import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLE_JOUEURS } from '../joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../stockage/stockage';
import { StockageService } from '../stockage/stockage.service';
import { CLE_HISTORIQUE, type PartieJouee } from './historique';
import { HistoriqueService } from './historique.service';

const PARTIE: PartieJouee = {
  jeu: 'intrus',
  vainqueur: 'civils',
  joueurs: [
    { prenom: 'Léa', role: 'civil', tourElimination: null },
    { prenom: 'Tom', role: 'intrus', tourElimination: 1 },
    { prenom: 'Zoé', role: 'civil', tourElimination: null },
  ],
};

describe('HistoriqueService et les joueurs inscrits', () => {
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

  it('retient la partie de joueurs tous inscrits', () => {
    const historique = TestBed.inject(HistoriqueService);

    historique.ajouter(PARTIE);

    expect(historique.parties()).toEqual([PARTIE]);
  });

  it('ne retient pas les joueurs renommés ou retirés pendant la partie', () => {
    const historique = TestBed.inject(HistoriqueService);
    // Dans « Modifier les joueurs », Léa devient Lou et Zoé s’en va.
    stockage.ecrire(CLE_JOUEURS, ['Lou', 'Tom']);

    historique.ajouter(PARTIE);

    const attendu = [{ ...PARTIE, joueurs: [PARTIE.joueurs[1]] }];
    expect(historique.parties()).toEqual(attendu);
    expect(stockage.lire(CLE_HISTORIQUE, [], Array.isArray)).toEqual(attendu);
  });

  it('oublie une partie dont aucun joueur n’est encore inscrit', () => {
    const historique = TestBed.inject(HistoriqueService);
    stockage.ecrire(CLE_JOUEURS, ['Lou']);

    historique.ajouter(PARTIE);

    expect(historique.parties()).toEqual([]);
  });
});
