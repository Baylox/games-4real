import { Component, input } from '@angular/core';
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
  readonly regles = input.required<ReglesDuJeu>();
  readonly exemple = input<ExempleDePartie | null>(null);

  protected nomDe(ligne: LigneDeRegle): string | null {
    return typeof ligne === 'string' ? null : ligne.nom;
  }

  protected texteDe(ligne: LigneDeRegle): string {
    return typeof ligne === 'string' ? ligne : ligne.texte;
  }
}
