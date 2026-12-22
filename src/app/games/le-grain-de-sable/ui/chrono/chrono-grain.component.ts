import { Component, computed, input, output } from '@angular/core';
import { formaterTemps } from '../../../le-chrono/ui/libelles';
import { consigneChrono, libelleCible, libelleManche, tourDe } from '../libelles';

/**
 * L'essai court. `ecoule` : le temps écoulé en centièmes tant que le chrono s'affiche, `null` une
 * fois caché. Caché, l'écran ne dépend plus de rien qui passe. Il reste en place après « Stop »,
 * jusqu'au même moment pour tous : de loin, rien ne dit que le joueur a fini.
 */
@Component({
  selector: 'app-chrono-grain',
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
        [disabled]="arrete()"
        (click)="stop.emit()"
      >
        Stop
      </button>
    </div>
  `,
  styleUrl: './chrono-grain.component.scss',
  host: { class: 'ecran' },
})
export class ChronoGrainComponent {
  readonly prenom = input.required<string>();
  readonly cible = input.required<number>();
  readonly ecoule = input.required<number | null>();
  readonly manche = input.required<number>();
  /** « Stop » a été touché : seule la consigne change, l'essai court toujours. */
  readonly arrete = input.required<boolean>();

  readonly stop = output<void>();

  protected readonly visible = computed(() => this.ecoule() !== null);
  protected readonly affichage = computed(() => {
    const ecoule = this.ecoule();
    return ecoule === null ? 'Chrono caché' : formaterTemps(ecoule);
  });
  protected readonly consigne = computed(() => consigneChrono(this.visible(), this.arrete()));
  protected readonly titre = computed(() => tourDe(this.prenom()));
  protected readonly libelleCible = computed(() => libelleCible(this.cible()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche()));
}
