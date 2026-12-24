import { Component, input, output } from '@angular/core';
import { CartesCacheesComponent } from '../../../../shared/ui/cartes-cachees/cartes-cachees.component';
import { listerPrenoms } from '../../../../shared/ui/format';
import { ContratComponent } from '../contrat/contrat.component';
import type { JoueurAffiche, Soupcon } from '../vue-partie';

/** Juste avant la révélation : ce que la table croyait d'un joueur. */
@Component({
  selector: 'app-soupcons',
  imports: [CartesCacheesComponent, ContratComponent],
  templateUrl: './soupcons.component.html',
  styleUrl: './soupcons.component.scss',
  host: { class: 'ecran' },
})
export class SoupconsComponent {
  readonly joueur = input.required<JoueurAffiche>();
  readonly soupcons = input.required<readonly Soupcon[]>();

  readonly devoiler = output<void>();

  protected readonly listerPrenoms = listerPrenoms;
}
