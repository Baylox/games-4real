import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLE_HISTORIQUE, estHistorique } from '../historique/historique';
import { HistoriqueService } from '../historique/historique.service';
import { ScoresService } from '../scores/scores.service';
import { creerStockageEnMemoire, type Stockage } from '../stockage/stockage';
import { StockageService } from '../stockage/stockage.service';
import { CLE_COULEURS_DES_JOUEURS } from './couleurs';
import { CLE_JOUEURS } from './joueurs';
import { JoueursService } from './joueurs.service';

describe('JoueursService.remplacer, avec un prénom écrit autrement', () => {
  let stockage: Stockage;

  beforeEach(() => {
    stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS, ['Alice', 'Bruno']);
    // Alice porte une autre couleur que celle de sa place, pour voir qu’elle la garde.
    stockage.ecrire(CLE_COULEURS_DES_JOUEURS, [
      { prenom: 'Alice', couleur: 3 },
      { prenom: 'Bruno', couleur: 0 },
    ]);
    stockage.ecrire('scores', [
      { prenom: 'Alice', points: 4 },
      { prenom: 'Bruno', points: 2 },
    ]);
    stockage.ecrire(CLE_HISTORIQUE, [
      {
        jeu: 'intrus',
        vainqueur: 'intrus',
        joueurs: [
          { prenom: 'Alice', role: 'civil', tourElimination: 1 },
          { prenom: 'Bruno', role: 'intrus', tourElimination: null },
        ],
      },
    ]);
    TestBed.configureTestingModule({
      providers: [{ provide: StockageService, useValue: stockage }],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  const prenomsDeLHistorique = (parties: readonly { joueurs: readonly { prenom: string }[] }[]) =>
    parties.map((partie) => partie.joueurs.map(({ prenom }) => prenom));

  it('garde les points, l’historique et la couleur d’Alice, et ne fait partir que Bruno', () => {
    const joueurs = TestBed.inject(JoueursService);
    const scores = TestBed.inject(ScoresService);
    const historique = TestBed.inject(HistoriqueService);

    joueurs.remplacer(['alice', 'Zoé'], []);

    expect(scores.scores()).toEqual([{ prenom: 'Alice', points: 4 }]);
    expect(prenomsDeLHistorique(historique.parties())).toEqual([['Alice']]);
    expect(prenomsDeLHistorique(stockage.lire(CLE_HISTORIQUE, [], estHistorique))).toEqual([
      ['Alice'],
    ]);
    expect(joueurs.couleurs()).toEqual([
      { prenom: 'alice', couleur: 3 },
      { prenom: 'Zoé', couleur: 0 },
    ]);
  });
});
