import { Component, computed, input, output } from '@angular/core';
import { consigneEssai, libelleCible, libelleManche, messageInterrompu, tourDe } from '../libelles';

/**
 * Le joueur tient le téléphone et voit la cible. « Partir » est au milieu de l'écran, là où le
 * chrono va s'afficher : loin de « Stop », en bas, pour qu'un double toucher n'arrête rien.
 */
@Component({
  selector: 'app-essai-chrono',
  template: `
    <header class="ecran__entete">
      <p class="manche" data-testid="manche">{{ libelleManche() }}</p>
      <h1 class="essai__titre" data-testid="titre-essai">{{ titre() }}</h1>
      <p class="cible" data-testid="cible">{{ libelleCible() }}</p>
      @if (interrompu()) {
        <p class="essai__interrompu" data-testid="essai-interrompu" role="status">
          {{ messageInterrompu }}
        </p>
      }
      <p class="chapeau" data-testid="consigne-essai">{{ consigne() }}</p>
    </header>

    <div class="cadran">
      <button
        type="button"
        class="bouton bouton--principal essai__partir"
        data-testid="bouton-partir"
        (click)="partir.emit()"
      >
        Partir
      </button>
    </div>
  `,
  styleUrl: './essai.component.scss',
  host: { class: 'ecran' },
})
export class EssaiChronoComponent {
  readonly prenom = input.required<string>();
  readonly cible = input.required<number>();
  readonly interrompu = input.required<boolean>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  readonly partir = output<void>();

  protected readonly messageInterrompu = messageInterrompu();
  protected readonly titre = computed(() => tourDe(this.prenom()));
  protected readonly libelleCible = computed(() => libelleCible(this.cible()));
  protected readonly consigne = computed(() => consigneEssai(this.cible()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
}
