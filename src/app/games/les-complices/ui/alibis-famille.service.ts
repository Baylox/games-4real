import { computed, inject, Injectable, signal } from '@angular/core';
import { StockageService } from '../../../core/stockage/stockage.service';
import {
  ajouterAlibiFamille,
  alibisFamilleEnregistres,
  ErreurAlibisFamille,
  MAXIMUM_ALIBIS_FAMILLE,
  retirerAlibiFamille,
  type CodeErreurAlibiFamille,
} from '../session/alibis-famille';
import { CLE_ALIBIS_FAMILLE_COMPLICES } from '../session/cles';

/**
 * Les alibis écrits par la famille pour Les complices, gardés sur l'appareil. Partagé par l'écran
 * qui les écrit et par la configuration, qui ne propose l'option qu'à partir du premier.
 */
@Injectable({ providedIn: 'root' })
export class AlibisFamilleService {
  private readonly stockage = inject(StockageService);
  private readonly etat = signal<readonly string[]>(alibisFamilleEnregistres(this.stockage));

  readonly alibis = this.etat.asReadonly();
  readonly complet = computed(() => this.etat().length >= MAXIMUM_ALIBIS_FAMILLE);

  /** Ajoute l'alibi, ou rend la raison du refus sans rien changer. */
  ajouter(candidat: string): CodeErreurAlibiFamille | null {
    try {
      this.enregistrer(ajouterAlibiFamille(this.etat(), candidat));
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurAlibisFamille) {
        return erreur.code;
      }
      throw erreur;
    }
  }

  retirer(position: number): void {
    this.enregistrer(retirerAlibiFamille(this.etat(), position));
  }

  private enregistrer(alibis: readonly string[]): void {
    this.etat.set(alibis);
    this.stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, alibis);
  }
}
