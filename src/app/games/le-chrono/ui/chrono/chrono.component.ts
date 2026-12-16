import { Component, computed, input, output } from '@angular/core';
import { consigneChrono, formaterTemps, libelleCible, libelleManche, tourDe } from '../libelles';

/**
 * Le chrono tourne. `ecoule` : le temps écoulé en centièmes tant que le chrono s'affiche, `null`
 * une fois caché. Caché, l'écran ne dépend plus de rien qui passe : aucun chiffre, aucune
 * animation. « Stop » reste à la même place du début à la fin, et n'est jamais bloqué.
 */
@Component({
  selector: 'app-chrono-chrono',
  template: `
    <header class="ecran__entete">
      <p class="manche" data-testid="manche">{{ libelleManche() }}</p>
      <h1 class="chrono__titre" data-testid="titre-chrono">{{ titre() }}</h1>
      <p class="cible" data-testid="cible">{{ libelleCible() }}</p>
    </header>

    <div class="cadran" [class.cadran--cache]="!visible()">
      <p class="cadran__affichage" data-testid="cadran">{{ affichage() }}</p>
      <p class="cadran__consigne" data-testid="consigne-chrono">{{ consigne() }}</p>
    </div>

    <div class="zone-pouce">
      <button
        type="button"
        class="bouton bouton--principal bouton-geant"
        data-testid="bouton-stop"
        (click)="stop.emit()"
      >
        Stop
      </button>
    </div>
  `,
  styleUrl: './chrono.component.scss',
  host: { class: 'ecran' },
})
export class ChronoChronoComponent {
  readonly prenom = input.required<string>();
  readonly cible = input.required<number>();
  readonly ecoule = input.required<number | null>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  readonly stop = output<void>();

  protected readonly visible = computed(() => this.ecoule() !== null);
  protected readonly affichage = computed(() => {
    const ecoule = this.ecoule();
    return ecoule === null ? 'Chrono caché' : formaterTemps(ecoule);
  });
  protected readonly consigne = computed(() => consigneChrono(this.visible()));
  protected readonly titre = computed(() => tourDe(this.prenom()));
  protected readonly libelleCible = computed(() => libelleCible(this.cible()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
}
