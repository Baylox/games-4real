import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import {
  chapeauDepouillement,
  libelleJour,
  libelleReveler,
  libelleVoix,
  titreDepouillement,
} from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

/** Les voix sont comptées : la table se rassemble avant de révéler le camp du joueur désigné. */
@Component({
  selector: 'app-depouillement',
  imports: [CarteComponent],
  templateUrl: './depouillement.component.html',
  styleUrl: './depouillement.component.scss',
  host: { class: 'ecran' },
})
export class DepouillementComponent {
  readonly numero = input.required<number>();
  readonly designe = input.required<string>();
  readonly decompte =
    input.required<readonly { readonly joueur: JoueurAffiche; readonly voix: number }[]>();

  readonly reveler = output<void>();

  protected readonly jour = computed(() => libelleJour(this.numero()));
  protected readonly titre = computed(() => titreDepouillement(this.designe()));
  protected readonly chapeau = chapeauDepouillement();
  protected readonly libelleReveler = computed(() => libelleReveler(this.designe()));
  protected readonly libelleVoix = libelleVoix;
}
