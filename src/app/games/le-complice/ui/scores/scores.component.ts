import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { CorrigeVisible } from '../../session/lecture';
import { chapeauScores, libelleManche, libelleScore, titreScores } from '../libelles';
import type { ScoreAffiche } from '../vue-partie';

/** Le quiz est fini : toute la table voit les scores et discute. */
@Component({
  selector: 'app-scores',
  imports: [CarteComponent],
  templateUrl: './scores.component.html',
  styleUrl: './scores.component.scss',
  host: { class: 'ecran' },
})
export class ScoresComponent {
  readonly joueurs = input.required<readonly ScoreAffiche[]>();
  readonly corrige = input.required<readonly CorrigeVisible[]>();
  readonly total = input.required<number>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  readonly voter = output<void>();

  protected readonly titre = titreScores();
  protected readonly chapeau = chapeauScores();
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
  protected readonly libelleScore = libelleScore;
}
