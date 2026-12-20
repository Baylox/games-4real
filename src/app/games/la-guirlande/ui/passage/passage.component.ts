import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import { consignePassage, libelleManche, titrePassage } from '../libelles';

/** Le téléphone change de mains : rien ne se touche avant « C’est moi ». */
@Component({
  selector: 'app-passage-guirlande',
  imports: [PapilloteComponent],
  template: `
    <header class="ecran__entete">
      <p class="manche" data-testid="manche">{{ libelleManche() }}</p>
      <h1 class="passage__titre" data-testid="titre-passage">{{ titre() }}</h1>
      <p class="chapeau">{{ consigne() }}</p>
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
export class PassageGuirlandeComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly longueur = input.required<number>();
  /** Papillotes à accrocher, deux avec « Deux papillotes à la fois ». */
  readonly parTour = input<1 | 2>(1);
  /** « À rebours » : la guirlande se rejoue de la dernière papillote à la première. */
  readonly aRebours = input(false);
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  readonly cEstMoi = output<void>();

  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly consigne = computed(() =>
    consignePassage(this.prenom(), this.longueur(), this.parTour(), this.aRebours()),
  );
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
}
