import { Component, computed, input, output } from '@angular/core';
import { chapeauFin, texteDesSoupcons, titreFin } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import type { FinAffichee } from '../vue-partie';

/** La partie à livre ouvert : les complices, qui les a vus, le plus beau mensonge et les alibis. */
@Component({
  selector: 'app-fin-complices',
  imports: [PrenomComponent],
  templateUrl: './fin-complices.component.html',
  styleUrl: './fin-complices.component.scss',
  host: { class: 'ecran' },
})
export class FinComplicesComponent {
  readonly fin = input.required<FinAffichee>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreFin(this.fin().vainqueur));
  protected readonly chapeau = computed(() => {
    const { complices, temoins } = this.fin();
    return chapeauFin(complices.filter(({ trouve }) => trouve).length, temoins.length);
  });
  protected readonly texteDesSoupcons = texteDesSoupcons;
}
