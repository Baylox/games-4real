import { computed, inject, Injectable, signal } from '@angular/core';
import { StockageService } from '../../../core/stockage/stockage.service';
import { CLE_THEMES_FAMILLE_BOMBE } from '../session/cles';
import {
  ajouterThemeFamille,
  ErreurThemesFamille,
  MAXIMUM_THEMES_FAMILLE,
  retirerThemeFamille,
  themesFamilleEnregistres,
  type CodeErreurThemeFamille,
} from '../session/themes-famille';

/** Les thèmes écrits par la famille pour La bombe, gardés sur l'appareil. */
@Injectable({ providedIn: 'root' })
export class ThemesFamilleService {
  private readonly stockage = inject(StockageService);
  private readonly etat = signal<readonly string[]>(themesFamilleEnregistres(this.stockage));

  readonly themes = this.etat.asReadonly();
  readonly complet = computed(() => this.etat().length >= MAXIMUM_THEMES_FAMILLE);

  /** Ajoute le thème, ou rend la raison du refus sans rien changer. */
  ajouter(candidat: string): CodeErreurThemeFamille | null {
    try {
      this.enregistrer(ajouterThemeFamille(this.etat(), candidat));
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurThemesFamille) {
        return erreur.code;
      }
      throw erreur;
    }
  }

  retirer(position: number): void {
    this.enregistrer(retirerThemeFamille(this.etat(), position));
  }

  private enregistrer(themes: readonly string[]): void {
    this.etat.set(themes);
    this.stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, themes);
  }
}
