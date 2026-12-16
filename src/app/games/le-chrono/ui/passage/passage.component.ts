import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import { consignePassage, libelleManche, titrePassage } from '../libelles';

/** Le téléphone change de mains : rien ne se touche avant « C’est moi ». */
@Component({
  selector: 'app-passage-chrono',
  imports: [PapilloteComponent],
  template: `
    <header class="ecran__entete">
      <p class="manche" data-testid="manche">{{ libelleManche() }}</p>
      <h1 class="passage__titre" data-testid="titre-passage">{{ titre() }}</h1>
      <p class="chapeau" data-testid="consigne-passage">{{ consigne() }}</p>
    </header>

    <div class="passage__scene">
      <app-papillote taille="moyenne" [teinte]="teinte()" />
    </div>

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal bouton-geant" (click)="cEstMoi.emit()">
        C’est moi
      </button>
    </div>
  `,
  styleUrl: './passage.component.scss',
  host: { class: 'ecran' },
})
export class PassageChronoComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly cible = input.required<number>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  readonly cEstMoi = output<void>();

  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly consigne = computed(() => consignePassage(this.prenom(), this.cible()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
}
