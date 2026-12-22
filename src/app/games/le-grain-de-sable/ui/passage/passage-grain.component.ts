import { Component, computed, input, output } from '@angular/core';
import { consigneQuestion, libelleManche, titrePassage } from '../libelles';

/** Le téléphone change de mains : la question à lire à la table, rien ne part avant « C’est moi ». */
@Component({
  selector: 'app-passage-grain',
  template: `
    <header class="ecran__entete">
      <p class="manche" data-testid="manche">{{ libelleManche() }}</p>
      <h1 class="passage__titre" data-testid="titre-passage">{{ titre() }}</h1>
      <p class="chapeau" data-testid="consigne-passage">{{ consigne() }}</p>
    </header>

    <div class="passage__scene">
      <p class="passage__question" data-testid="question">{{ question() }}</p>
    </div>

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal bouton-geant" (click)="cEstMoi.emit()">
        C’est moi
      </button>
    </div>
  `,
  styleUrl: './passage-grain.component.scss',
  host: { class: 'ecran' },
})
export class PassageGrainComponent {
  readonly prenom = input.required<string>();
  readonly question = input.required<string>();
  readonly manche = input.required<number>();

  readonly cEstMoi = output<void>();

  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly consigne = computed(() => consigneQuestion(this.prenom()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche()));
}
