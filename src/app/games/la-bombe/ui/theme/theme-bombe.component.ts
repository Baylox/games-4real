import { Component, computed, input, output } from '@angular/core';
import { consigneTheme, libelleManche, titreTheme } from '../libelles';

/**
 * Celui qui commence lit le thème à toute la table. Rien ne brûle : la lecture ne se fait jamais
 * contre la montre, et chacun découvre le thème en même temps.
 */
@Component({
  selector: 'app-theme-bombe',
  templateUrl: './theme-bombe.component.html',
  styleUrl: './theme-bombe.component.scss',
  host: { class: 'ecran' },
})
export class ThemeBombeComponent {
  readonly theme = input.required<string>();
  readonly prenom = input.required<string>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();
  /** Manche de départage : ceux qui la jouent. */
  readonly departage = input<readonly string[] | undefined>(undefined);

  readonly allumer = output<void>();

  protected readonly titre = titreTheme();
  protected readonly consigne = computed(() => consigneTheme(this.prenom()));
  protected readonly libelleManche = computed(() =>
    libelleManche(this.manche(), this.manches(), this.departage() !== undefined),
  );
}
