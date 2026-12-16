import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { consigneReponses, passageAuCapitaine, titreReponses } from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

/** Toute la table connaît son numéro : chacun répond au thème à voix haute. */
@Component({
  selector: 'app-reponses',
  imports: [PapilloteComponent],
  templateUrl: './reponses.component.html',
  styleUrl: './reponses.component.scss',
  host: { class: 'ecran' },
})
export class ReponsesComponent {
  readonly joueurs = input.required<readonly JoueurAffiche[]>();
  readonly capitaine = input.required<string>();

  readonly ranger = output<void>();

  protected readonly titre = titreReponses();
  protected readonly consigne = consigneReponses();
  protected readonly passage = computed(() => passageAuCapitaine(this.capitaine()));
}
