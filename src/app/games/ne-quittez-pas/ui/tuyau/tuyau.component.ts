import { Component, computed, input } from '@angular/core';
import { libelleMemeCamp } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import type { TuyauAffiche } from '../vue-partie';

/** Deux prénoms, puis « Même camp » ou « Camps opposés », avec un signe : jamais une couleur seule. */
@Component({
  selector: 'app-tuyau',
  imports: [PrenomComponent],
  template: `
    <span class="tuyau__prenoms"
      ><app-prenom [joueur]="tuyau().un" />&ngsp;et&ngsp;<app-prenom [joueur]="tuyau().deux"
    /></span>
    <span class="tuyau__camps"
      ><span class="tuyau__signe" aria-hidden="true">{{ tuyau().memeCamp ? '=' : '≠' }}</span
      >{{ camps() }}</span
    >
  `,
  styleUrl: './tuyau.component.scss',
  host: { '[class.tuyau--grand]': 'grand()' },
})
export class TuyauComponent {
  readonly tuyau = input.required<TuyauAffiche>();
  /** Celui que lit la personne qui tient le téléphone. */
  readonly grand = input(false);

  protected readonly camps = computed(() => libelleMemeCamp(this.tuyau().memeCamp));
}
