import { computed, inject, Injectable, signal } from '@angular/core';
import { CLE_JOUEURS, estListeDePrenoms } from '../joueurs/joueurs';
import { StockageService } from '../stockage/stockage.service';
import {
  ajouterPartie,
  CLE_HISTORIQUE,
  estHistorique,
  HISTORIQUE_VIDE,
  partieDesInscrits,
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

  /**
   * Retient une partie finie, sans les joueurs renommés ou retirés en cours de route : la liste
   * des joueurs est relue ici, sans passer par `JoueursService` qui dépend de ce service.
   */
  ajouter(partie: PartieJouee): void {
    const inscrits = this.stockage.lire<readonly string[] | null>(
      CLE_JOUEURS,
      null,
      estListeDePrenoms,
    );
    const retenue = partieDesInscrits(partie, inscrits);
    if (retenue !== null) {
      this.enregistrer(ajouterPartie(this.etat(), retenue));
    }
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
