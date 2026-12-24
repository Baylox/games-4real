import { Component, computed, input, output } from '@angular/core';
import { SacreComponent } from '../../../../shared/ui/sacre/sacre.component';
import { chapeauFin, titreFin } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import { TuyauComponent } from '../tuyau/tuyau.component';
import type { FinAffichee } from '../vue-partie';

/** Qui gagne, qui était de la bande, qui a été accusé, et toute la nuit sous un volet. */
@Component({
  selector: 'app-fin-nuit',
  imports: [PrenomComponent, SacreComponent, TuyauComponent],
  templateUrl: './fin-nuit.component.html',
  styleUrl: './fin-nuit.component.scss',
  host: { class: 'ecran' },
})
export class FinNuitComponent {
  readonly fin = input.required<FinAffichee>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly teintes = computed(() => this.fin().gagnants.map(({ teinte }) => teinte));
  protected readonly titre = computed(() => titreFin(this.fin().vainqueur));
  protected readonly chapeau = computed(() => chapeauFin(this.fin().raison, this.fin().vols));
}
