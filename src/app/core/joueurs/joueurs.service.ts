import { computed, inject, Injectable, signal } from '@angular/core';
import { ScoresService } from '../scores/scores.service';
import { StockageService } from '../stockage/stockage.service';
import {
  ajouterJoueur,
  deplacerJoueur,
  ErreurJoueurs,
  estListeDePrenoms,
  MAXIMUM_JOUEURS,
  nettoyerPrenom,
  renommerJoueur,
  retirerJoueur,
  type CodeErreurJoueurs,
} from './joueurs';

const CLE = 'joueurs';

@Injectable({ providedIn: 'root' })
export class JoueursService {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly etat = signal<readonly string[]>(
    this.stockage.lire<readonly string[]>(CLE, [], estListeDePrenoms),
  );

  readonly prenoms = this.etat.asReadonly();
  readonly complet = computed(() => this.etat().length >= MAXIMUM_JOUEURS);

  ajouter(prenom: string): CodeErreurJoueurs | null {
    return this.appliquer(() => ajouterJoueur(this.etat(), prenom));
  }

  renommer(index: number, prenom: string): CodeErreurJoueurs | null {
    const ancien = this.etat()[index];
    const erreur = this.appliquer(() => renommerJoueur(this.etat(), index, prenom));
    if (erreur === null) {
      this.scores.renommer(ancien, nettoyerPrenom(prenom));
    }
    return erreur;
  }

  retirer(index: number): void {
    const prenom = this.etat()[index];
    if (this.appliquer(() => retirerJoueur(this.etat(), index)) === null) {
      this.scores.retirer(prenom);
    }
  }

  deplacer(depuis: number, vers: number): void {
    this.appliquer(() => deplacerJoueur(this.etat(), depuis, vers));
  }

  private appliquer(operation: () => readonly string[]): CodeErreurJoueurs | null {
    try {
      const prenoms = operation();
      this.etat.set(prenoms);
      this.stockage.ecrire(CLE, prenoms);
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurJoueurs) {
        return erreur.code;
      }
      throw erreur;
    }
  }
}
