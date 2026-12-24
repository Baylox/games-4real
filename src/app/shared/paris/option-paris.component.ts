import { Component, computed, inject, signal } from '@angular/core';
import { JoueursService } from '../../core/joueurs/joueurs.service';
import { StockageService } from '../../core/stockage/stockage.service';
import { descriptionOption } from './libelles-paris';
import { enregistrerOptionParis, lireOptionParis } from './paris-du-jeu';

/** À partir de trois présents, deux jouent et quelqu'un regarde. */
const PRESENTS_POUR_PARIER = 3;

/** L'option de l'écran de configuration ; rien à deux présents. Le choix est retenu aussitôt. */
@Component({
  selector: 'app-option-paris',
  template: `
    @if (proposee()) {
      <label class="option" data-testid="option-paris">
        <input
          type="checkbox"
          aria-describedby="aide-paris"
          [checked]="active()"
          (change)="choisir($event)"
        />
        <span class="option__texte">
          <span>Le pari de la table</span>
          <span class="option__aide" id="aide-paris">{{ description }}</span>
        </span>
      </label>
    }
  `,
  styles: `
    :host:empty {
      display: none;
    }
  `,
})
export class OptionParisComponent {
  private readonly stockage = inject(StockageService);
  private readonly presents = inject(JoueursService).presents;

  protected readonly proposee = computed(() => this.presents().length >= PRESENTS_POUR_PARIER);
  protected readonly active = signal(lireOptionParis(this.stockage));
  protected readonly description = descriptionOption();

  protected choisir(evenement: Event): void {
    this.active.set((evenement.target as HTMLInputElement).checked);
    enregistrerOptionParis(this.stockage, this.active());
  }
}
