import { Component, computed, input, output } from '@angular/core';
import { SacreComponent } from '../../../../shared/ui/sacre/sacre.component';
import { verdictEnChiffres } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import { PrenomsComponent } from '../prenom/prenoms.component';
import type { FinAffichee } from '../vue-partie';

/** La partie à livre ouvert : les complices, le plus beau piège, puis le compte qui désigne le camp vainqueur. */
@Component({
  selector: 'app-fin-complices',
  imports: [PrenomComponent, PrenomsComponent, SacreComponent],
  templateUrl: './fin-complices.component.html',
  styleUrl: './fin-complices.component.scss',
  host: { class: 'ecran' },
})
export class FinComplicesComponent {
  readonly fin = input.required<FinAffichee>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  /** Les cartes des deux complices, ceux que nomme le titre. */
  protected readonly teintes = computed(() => this.fin().complices.map(({ teinte }) => teinte));
  protected readonly verdict = computed(() =>
    verdictEnChiffres(this.fin().trouveurs.length, this.fin().temoins.length),
  );
}
