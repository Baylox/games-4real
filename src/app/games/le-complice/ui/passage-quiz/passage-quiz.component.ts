import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import {
  chapeauPassageQuiz,
  libelleCommencerLeQuiz,
  libelleManche,
  titrePassage,
} from '../libelles';

/** Entre deux joueurs du quiz : l'écran est vide de toute question, le temps de passer le téléphone. */
@Component({
  selector: 'app-passage-quiz',
  imports: [PapilloteComponent],
  templateUrl: './passage-quiz.component.html',
  styleUrl: './passage-quiz.component.scss',
  host: { class: 'ecran' },
})
export class PassageQuizComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();
  /** Le nombre de questions de la manche. */
  readonly total = input.required<number>();

  readonly commencer = output<void>();

  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly chapeau = computed(() => chapeauPassageQuiz(this.prenom(), this.total()));
  protected readonly libelleCommencer = computed(() => libelleCommencerLeQuiz(this.prenom()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
}
