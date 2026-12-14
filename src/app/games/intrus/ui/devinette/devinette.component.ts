import { Component, computed, input, output, signal } from '@angular/core';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/papillote/mesure';
import type { DevinetteEnCours } from '../../session/lecture';

@Component({
  selector: 'app-devinette',
  templateUrl: './devinette.component.html',
  styleUrl: './devinette.component.scss',
  host: { class: 'ecran' },
})
export class DevinetteComponent {
  readonly devinette = input.required<DevinetteEnCours>();

  readonly resultat = output<boolean>();

  protected readonly motRevele = signal(false);
  protected readonly lettres = computed(() => longueurDuPlusLongSegment(this.devinette().motCivil));
}
