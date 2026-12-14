import { Injectable } from '@angular/core';
import { creerStockageNavigateur, type GardeDeType, type Stockage } from './stockage';

@Injectable({ providedIn: 'root' })
export class StockageService implements Stockage {
  private readonly stockage = creerStockageNavigateur();

  lire<T>(cle: string, valeurParDefaut: T, estValide: GardeDeType<T>): T {
    return this.stockage.lire(cle, valeurParDefaut, estValide);
  }

  ecrire(cle: string, valeur: unknown): boolean {
    return this.stockage.ecrire(cle, valeur);
  }

  supprimer(cle: string): void {
    this.stockage.supprimer(cle);
  }
}
