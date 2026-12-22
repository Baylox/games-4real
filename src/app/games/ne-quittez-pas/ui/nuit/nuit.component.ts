import { Component, input, output } from '@angular/core';
import { PrenomComponent } from '../prenom/prenom.component';
import { TuyauComponent } from '../tuyau/tuyau.component';
import type { AppelRaconte } from '../vue-partie';

/** Un appel de la nuit, rejoué devant toute la table : ce qu'on lui demandait, et ce qu'il a tu. */
@Component({
  selector: 'app-nuit',
  imports: [PrenomComponent, TuyauComponent],
  templateUrl: './nuit.component.html',
  styleUrl: './nuit.component.scss',
  host: { class: 'ecran' },
})
export class NuitComponent {
  readonly appel = input.required<AppelRaconte>();
  readonly moment = input.required<string>();
  readonly libelleSuite = input.required<string>();

  readonly suite = output<void>();
}
