import { Component, computed, input, output } from '@angular/core';
import { aideComplice, libelleQuestion } from '../libelles';
import type { JoueurAffiche, QuestionAffichee } from '../vue-partie';

/** Une question du quiz, pour le seul joueur qui tient le téléphone. */
@Component({
  selector: 'app-question',
  templateUrl: './question.component.html',
  styleUrl: './question.component.scss',
  host: { class: 'ecran' },
})
export class QuestionComponent {
  readonly joueur = input.required<JoueurAffiche>();
  readonly question = input.required<QuestionAffichee>();

  /** La place du choix touché. */
  readonly reponse = output<number>();

  protected readonly numero = computed(() =>
    libelleQuestion(this.question().rang, this.question().total),
  );
  protected readonly aideComplice = aideComplice();
}
