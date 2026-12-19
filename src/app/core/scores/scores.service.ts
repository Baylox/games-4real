import { computed, inject, Injectable, signal } from '@angular/core';
import { CLE_JOUEURS, estListeDePrenoms } from '../joueurs/joueurs';
import { StockageService } from '../stockage/stockage.service';
import {
  ajouterPoints,
  classement,
  estScores,
  gainsDesInscrits,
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

  /**
   * Crédite les gains d'une partie finie. La liste des joueurs est relue ici, sans passer par
   * `JoueursService` qui dépend de ce service : un joueur renommé ou retiré en pleine partie
   * n'est plus inscrit, ses points de cette partie-là sont perdus plutôt qu'attribués à un fantôme.
   */
  ajouter(gains: readonly ScoreJoueur[]): void {
    const inscrits = this.stockage.lire<readonly string[] | null>(
      CLE_JOUEURS,
      null,
      estListeDePrenoms,
    );
    this.enregistrer(ajouterPoints(this.etat(), gainsDesInscrits(gains, inscrits)));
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
