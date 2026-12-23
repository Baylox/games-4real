import { Component, computed, input, output } from '@angular/core';
import { verdictEnChiffres } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import { PrenomsComponent } from '../prenom/prenoms.component';
import type { FinAffichee } from '../vue-partie';

/** La partie à livre ouvert : les complices, le plus beau piège, puis le compte qui désigne le camp vainqueur. */
@Component({
  selector: 'app-fin-complices',
  imports: [PrenomComponent, PrenomsComponent],
  templateUrl: './fin-complices.component.html',
  styleUrl: './fin-complices.component.scss',
  host: { class: 'ecran' },
})
export class FinComplicesComponent {
  readonly fin = input.required<FinAffichee>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly verdict = computed(() =>
    verdictEnChiffres(this.fin().trouveurs.length, this.fin().temoins.length),
  );
}
