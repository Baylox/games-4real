import { computed, inject, Injectable, signal } from '@angular/core';
import { StockageService } from '../stockage/stockage.service';
import {
  ajouterPoints,
  classement,
  estScores,
  renommerDansScores,
  retirerDesScores,
  SCORES_VIDES,
  type ScoreJoueur,
  type Scores,
} from './scores';

const CLE = 'scores';

@Injectable({ providedIn: 'root' })
export class ScoresService {
  private readonly stockage = inject(StockageService);
  private readonly etat = signal<Scores>(this.stockage.lire<Scores>(CLE, SCORES_VIDES, estScores));

  readonly scores = this.etat.asReadonly();
  readonly classement = computed(() => classement(this.etat()));

  ajouter(gains: readonly ScoreJoueur[]): void {
    this.enregistrer(ajouterPoints(this.etat(), gains));
  }

  renommer(ancien: string, nouveau: string): void {
    this.enregistrer(renommerDansScores(this.etat(), ancien, nouveau));
  }

  retirer(prenom: string): void {
    this.enregistrer(retirerDesScores(this.etat(), prenom));
  }

  remettreAZero(): void {
    this.enregistrer(SCORES_VIDES);
  }

  private enregistrer(scores: Scores): void {
    this.etat.set(scores);
    this.stockage.ecrire(CLE, scores);
  }
}
