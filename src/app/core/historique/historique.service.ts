import { computed, inject, Injectable, signal } from '@angular/core';
import { StockageService } from '../stockage/stockage.service';
import {
  ajouterPartie,
  CLE_HISTORIQUE,
  estHistorique,
  HISTORIQUE_VIDE,
  renommerDansHistorique,
  retirerDeHistorique,
  type Historique,
  type PartieJouee,
} from './historique';
import { titresDeLaSoiree } from './titres';

@Injectable({ providedIn: 'root' })
export class HistoriqueService {
  private readonly stockage = inject(StockageService);
  private readonly etat = signal<Historique>(
    this.stockage.lire<Historique>(CLE_HISTORIQUE, HISTORIQUE_VIDE, estHistorique),
  );

  readonly parties = this.etat.asReadonly();
  readonly titres = computed(() => titresDeLaSoiree(this.etat()));

  ajouter(partie: PartieJouee): void {
    this.enregistrer(ajouterPartie(this.etat(), partie));
  }

  renommer(ancien: string, nouveau: string): void {
    this.enregistrer(renommerDansHistorique(this.etat(), ancien, nouveau));
  }

  retirer(prenom: string): void {
    this.enregistrer(retirerDeHistorique(this.etat(), prenom));
  }

  effacer(): void {
    this.enregistrer(HISTORIQUE_VIDE);
  }

  private enregistrer(historique: Historique): void {
    this.etat.set(historique);
    this.stockage.ecrire(CLE_HISTORIQUE, historique);
  }
}
