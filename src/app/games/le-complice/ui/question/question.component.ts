import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { aideComplice, conseilComplice, libelleQuestion } from '../libelles';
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
  protected readonly conseilComplice = conseilComplice();

  private readonly enonce = viewChild.required<ElementRef<HTMLElement>>('enonce');
  /** Change à chaque nouvelle question, même quand Angular garde le composant et ses boutons. */
  private readonly rang = computed(() => this.question().rang);

  constructor() {
    // Le lecteur d'écran lit la nouvelle question avec son numéro, au lieu de rester sur un
    // bouton qui affiche déjà un choix de la question suivante.
    afterRenderEffect({
      write: () => {
        this.rang();
        this.enonce().nativeElement.focus();
      },
    });
  }
}
