import { Component, computed, input, output, signal } from '@angular/core';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/papillote/mesure';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { DevinetteEnCours } from '../../session/lecture';
import type { AvecTeinte } from '../vue-partie';

@Component({
  selector: 'app-devinette',
  imports: [PapilloteComponent],
  templateUrl: './devinette.component.html',
  host: { class: 'ecran' },
})
export class DevinetteComponent {
  readonly devinette = input.required<AvecTeinte<DevinetteEnCours>>();

  readonly resultat = output<boolean>();

  protected readonly motRevele = signal(false);
  protected readonly lettres = computed(() => longueurDuPlusLongSegment(this.devinette().motCivil));
}
