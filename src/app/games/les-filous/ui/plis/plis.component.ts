import { Component, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { PLIS_PAR_MANCHE } from '../../domaine/contrats';
import { formaterPlis } from '../libelles';
import type { JoueurAffiche, JoueurAvecPlis } from '../vue-partie';

/** Le téléphone au milieu de la table : qui ramasse le pli touche son prénom. */
@Component({
  selector: 'app-plis',
  imports: [CarteComponent],
  templateUrl: './plis.component.html',
  styleUrl: './plis.component.scss',
  host: { class: 'ecran' },
})
export class PlisComponent {
  readonly pli = input.required<number>();
  readonly precedent = input.required<JoueurAffiche | null>();
  readonly joueurs = input.required<readonly JoueurAvecPlis[]>();

  readonly ramasse = output<number>();
  readonly annuler = output<void>();
  readonly relire = output<void>();

  protected readonly nombreDePlis = PLIS_PAR_MANCHE;
  protected readonly formaterPlis = formaterPlis;
}
