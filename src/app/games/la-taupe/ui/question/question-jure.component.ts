import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { chapeauQuestion, questionsRestantes, titreQuestion } from '../libelles';
import type { VueQuestion } from '../vue-partie';

/** La pendule est arrêtée : un juré se désigne, puis interroge un joueur à voix haute. */
@Component({
  selector: 'app-question-jure',
  imports: [CarteComponent],
  template: `
    <header class="ecran__entete">
      <h1 class="question__titre">{{ titre() }}</h1>
      <p class="chapeau">{{ chapeau() }}</p>
    </header>

    @if (vue().orateur === null) {
      <ul class="question__jures" role="list" aria-label="Les jurés">
        @for (jure of vue().jures; track jure.id) {
          <li>
            <button
              type="button"
              class="question__jure"
              [disabled]="jure.restantes === 0"
              (click)="parole.emit(jure.id)"
            >
              <app-carte taille="mini" [teinte]="jure.teinte" />
              <span class="question__prenom">{{ jure.prenom }}</span
              >&ngsp;
              <span class="question__restantes">{{ questionsRestantes(jure.restantes) }}</span>
            </button>
          </li>
        }
      </ul>
    }

    <div class="zone-pouce">
      <button
        type="button"
        class="bouton"
        [class.bouton--principal]="vue().orateur !== null"
        [class.bouton--discret]="vue().orateur === null"
        (click)="reprendre.emit()"
      >
        Reprendre, à {{ vue().auTrait }} de jouer
      </button>
    </div>
  `,
  styleUrl: './question-jure.component.scss',
  host: { class: 'ecran' },
})
export class QuestionJureComponent {
  readonly vue = input.required<VueQuestion>();

  /** La place du juré qui prend la parole. */
  readonly parole = output<number>();
  readonly reprendre = output<void>();

  protected readonly titre = computed(() => titreQuestion(this.vue().orateur));
  protected readonly chapeau = computed(() => chapeauQuestion(this.vue().orateur));
  protected readonly questionsRestantes = questionsRestantes;
}
