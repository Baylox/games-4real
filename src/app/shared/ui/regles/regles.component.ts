import { Component, DestroyRef, inject, input } from '@angular/core';
import { VoixService } from '../../../core/voix/voix.service';
import type { ExempleDePartie, LigneDeRegle, ReglesDuJeu } from './regles';

/**
 * « Les règles du jeu », repliées sur l'écran de configuration. Dépliées, elles donnent l'essentiel :
 * le but, puis les étapes. Les détails et l'exemple se déplient à leur tour.
 */
@Component({
  selector: 'app-regles',
  templateUrl: './regles.component.html',
  styleUrl: './regles.component.scss',
})
export class ReglesComponent {
  protected readonly voix = inject(VoixService);

  readonly regles = input.required<ReglesDuJeu>();
  readonly exemple = input<ExempleDePartie | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.voix.arreter());
  }

  /** L'essentiel seulement : le but et les étapes. */
  protected ecouterOuArreter(): void {
    if (this.voix.enLecture()) {
      this.voix.arreter();
      return;
    }
    const { but, etapes } = this.regles();
    this.voix.lire([but, ...etapes]);
  }

  /** Règles repliées, lecture finie. */
  protected surBascule(evenement: Event): void {
    if (!(evenement.target as HTMLDetailsElement).open) {
      this.voix.arreter();
    }
  }

  protected nomDe(ligne: LigneDeRegle): string | null {
    return typeof ligne === 'string' ? null : ligne.nom;
  }

  protected texteDe(ligne: LigneDeRegle): string {
    return typeof ligne === 'string' ? ligne : ligne.texte;
  }
}
