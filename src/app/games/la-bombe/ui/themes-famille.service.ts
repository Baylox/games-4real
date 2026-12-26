import { computed, inject, Injectable, signal, type Provider } from '@angular/core';
import { StockageService } from '../../../core/stockage/stockage.service';
import { THEMES_A_EMPORTER } from '../../../core/transfert/themes-a-emporter.token';
import type { FusionDesThemes, ThemesAEmporter } from '../../../core/transfert/transfert';
import { CLE_THEMES_FAMILLE_BOMBE } from '../session/cles';
import {
  ajouterThemeFamille,
  ErreurThemesFamille,
  fusionnerThemesFamille,
  lireThemesFamille,
  MAXIMUM_THEMES_FAMILLE,
  retirerThemeFamille,
  themesFamilleEnregistres,
  type CodeErreurThemeFamille,
} from '../session/themes-famille';

/**
 * Les thèmes écrits par la famille pour La bombe, gardés sur l'appareil. Fourni dès le démarrage
 * pour « Changer de téléphone » : ce service ne tire donc pas les thèmes du jeu (`themes.json`),
 * qui restent chargés avec la route de La bombe.
 */
@Injectable({ providedIn: 'root' })
export class ThemesFamilleService implements ThemesAEmporter {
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

  /** Relit des thèmes venus d'un autre téléphone, en écartant ceux qui ne sont pas permis. */
  lire(valeur: unknown): string[] {
    return lireThemesFamille(valeur);
  }

  /** Ajoute des thèmes venus d'un autre téléphone, sans doublon et dans la limite permise. */
  fusionner(apportes: readonly string[]): FusionDesThemes {
    const fusion = fusionnerThemesFamille(this.etat(), apportes);
    this.enregistrer(fusion.themes);
    return fusion;
  }

  retirer(position: number): void {
    this.enregistrer(retirerThemeFamille(this.etat(), position));
  }

  private enregistrer(themes: readonly string[]): void {
    this.etat.set(themes);
    this.stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, themes);
  }
}

/** Les thèmes de la famille de La bombe voyagent avec le volet « Changer de téléphone ». */
export function fournirThemesFamilleAuTransfert(): Provider {
  return { provide: THEMES_A_EMPORTER, useExisting: ThemesFamilleService };
}
