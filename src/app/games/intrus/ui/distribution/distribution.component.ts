import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/papillote/mesure';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

@Component({
  selector: 'app-distribution',
  imports: [PapilloteComponent],
  templateUrl: './distribution.component.html',
  styleUrl: './distribution.component.scss',
  host: { class: 'ecran' },
})
export class DistributionComponent {
  readonly prenom = input.required<string>();
  readonly mot = input.required<string | null>();
  readonly motVu = input.required<boolean>();
  readonly dernier = input.required<boolean>();

  readonly vu = output<void>();
  readonly suivant = output<void>();

  /** Se referme d'office quand le téléphone passe au joueur suivant. */
  protected readonly ouverte = linkedSignal({ source: this.prenom, computation: () => false });
  protected readonly lettres = computed(() => longueurDuPlusLongSegment(this.mot() ?? ''));

  protected ouvrir(): void {
    if (this.ouverte()) {
      return;
    }
    this.ouverte.set(true);
    if (!this.motVu()) {
      this.vu.emit();
    }
  }

  protected fermer(): void {
    this.ouverte.set(false);
  }

  protected surToucheEnfoncee(evenement: KeyboardEvent): void {
    if (estToucheDAppui(evenement)) {
      evenement.preventDefault();
      this.ouvrir();
    }
  }

  protected surToucheRelachee(evenement: KeyboardEvent): void {
    if (estToucheDAppui(evenement)) {
      evenement.preventDefault();
      this.fermer();
    }
  }
}
