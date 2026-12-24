import { Component, input, output } from '@angular/core';
import { CartesCacheesComponent } from '../../../../shared/ui/cartes-cachees/cartes-cachees.component';
import { listerPrenoms } from '../../../../shared/ui/format';
import { ContratComponent } from '../contrat/contrat.component';
import { libelleAnnonce } from '../libelles';
import type { Contrat } from '../../domaine/types';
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
  /** `null` : partie d'avant les annonces notées, la table s'en souvient seule. */
  readonly annonce = input.required<Contrat | null>();
  readonly soupcons = input.required<readonly Soupcon[]>();

  readonly devoiler = output<void>();

  protected readonly libelleAnnonce = libelleAnnonce;
  protected readonly listerPrenoms = listerPrenoms;
}
