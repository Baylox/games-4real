import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { consigneChrono, formaterTemps, libelleCible, libelleManche, tourDe } from '../libelles';

/**
 * Le chrono tourne. `ecoule` : le temps écoulé en centièmes tant que le chrono s'affiche, `null`
 * une fois caché. Caché, l'écran ne dépend plus de rien qui passe : aucun chiffre, aucune
 * animation. « Stop » reste à la même place du début à la fin, et n'est jamais bloqué.
 *
 * Le temps court dès l'arrivée de l'écran : le focus va droit sur « Stop », pour qu'un seul geste
 * (Entrée, Espace, double toucher du lecteur d'écran) l'arrête. Le bouton est décrit par le titre
 * et la cible, que le lecteur d'écran lit avec lui.
 */
@Component({
  selector: 'app-chrono-chrono',
  template: `
    <header class="ecran__entete">
      <p class="manche" data-testid="manche">{{ libelleManche() }}</p>
      <h1 id="titre-chrono" class="chrono__titre" data-testid="titre-chrono">{{ titre() }}</h1>
      <p id="cible-chrono" class="cible" data-testid="cible">{{ libelleCible() }}</p>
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
        aria-describedby="titre-chrono cible-chrono"
        #boutonStop
        (keydown)="ignorerLaRepetition($event)"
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

  private readonly boutonStop = viewChild.required<ElementRef<HTMLButtonElement>>('boutonStop');

  constructor() {
    // Une seule fois, à l'arrivée : le chrono qui se cache ensuite ne déplace pas le focus.
    afterNextRender({ write: () => this.boutonStop().nativeElement.focus() });
  }

  /**
   * Une touche maintenue sur « Partir » se répète sur « Stop », qui vient de prendre le focus :
   * cette répétition automatique n'arrête rien. Un vrai appui, lui, arrête toujours, sans délai.
   */
  protected ignorerLaRepetition(evenement: KeyboardEvent): void {
    if (evenement.repeat) {
      evenement.preventDefault();
    }
  }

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
