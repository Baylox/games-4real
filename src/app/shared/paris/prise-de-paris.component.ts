import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { HORLOGE } from '../../core/horloge.token';
import { JoueursService } from '../../core/joueurs/joueurs.service';
import { toucherTropRapproche } from '../../core/toucher/toucher';
import { CarteComponent } from '../ui/carte/carte.component';
import { revenirEnHautAChaqueEcran } from '../ui/haut-de-page';
import { teinteDuPrenom } from '../ui/teintes';
import { libelleDame, libelleFin, libelleQuestion } from './libelles-paris';
import { DAMES_A_PARIER, type DameAParier, type Duelliste, type FinAParier } from './paris';
import type { ParisDuJeu } from './paris-du-jeu';

/**
 * Avant le premier coup, le téléphone passe entre ceux qui regardent : « C’est moi », deux ou trois
 * paris d'un toucher chacun, au suivant. Le même écran et les mêmes gestes pour tous.
 */
@Component({
  selector: 'app-prise-de-paris',
  imports: [CarteComponent],
  template: `
    @if (paris().parieur(); as parieur) {
      @if (!enMain()) {
        <header class="ecran__entete">
          <h1 class="paris__titre">Passe le téléphone à {{ parieur }}</h1>
          <p class="chapeau">Le pari de la table&nbsp;: ceux qui regardent parient en secret.</p>
        </header>

        <div class="paris__scene">
          <app-carte taille="moyenne" [teinte]="teinte()" />
        </div>

        <div class="zone-pouce">
          <button
            type="button"
            class="bouton bouton--principal bouton-geant"
            (click)="prendreEnMain()"
          >
            C’est moi
          </button>
          <button type="button" class="bouton bouton--discret" (click)="clore()">
            Clore les paris et jouer
          </button>
        </div>
      } @else {
        <header class="ecran__entete">
          <h1 class="paris__titre">{{ parieur }}, fais tes paris</h1>
        </header>

        <fieldset class="paris__question">
          <legend>{{ libelleQuestion('vainqueur') }}</legend>
          <div class="segments paris__choix">
            @for (duelliste of table()?.duellistes; track duelliste; let id = $index) {
              <label class="segment">
                <input
                  type="radio"
                  name="pari-vainqueur"
                  [checked]="vainqueur() === id"
                  (change)="choisirVainqueur(id)"
                />
                {{ duelliste }}
              </label>
            }
          </div>
        </fieldset>

        <fieldset class="paris__question">
          <legend>{{ libelleQuestion('dame') }}</legend>
          <div class="segments paris__choix">
            @for (choix of dames; track choix) {
              <label class="segment">
                <input
                  type="radio"
                  name="pari-dame"
                  [checked]="dame() === choix"
                  (change)="dame.set(choix)"
                />
                {{ libelleDame(choix, table()?.duellistes ?? []) }}
              </label>
            }
          </div>
        </fieldset>

        @if (fins().length > 0) {
          <fieldset class="paris__question">
            <legend>{{ libelleQuestion('fin') }}</legend>
            <div class="segments paris__choix">
              @for (choix of fins(); track choix) {
                <label class="segment">
                  <input
                    type="radio"
                    name="pari-fin"
                    [checked]="fin() === choix"
                    (change)="fin.set(choix)"
                  />
                  {{ libelleFin(choix) }}
                </label>
              }
            </div>
          </fieldset>
        }

        <div class="zone-pouce">
          <button
            type="button"
            class="bouton bouton--principal"
            [disabled]="!complet()"
            (click)="valider()"
          >
            C’est parié
          </button>
        </div>
      }
    }
  `,
  styles: `
    .paris__titre {
      overflow-wrap: normal;
      word-break: normal;
      hyphens: manual;
    }

    .paris__scene {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: center;
      min-height: 6rem;
      border-radius: var(--rayon-grand);
      background: var(--surface-creuse);
    }

    .bouton-geant {
      min-height: 5rem;
      border-radius: var(--rayon-grand);
      font-family: var(--police-titre);
      font-size: calc(1.6rem * var(--echelle-titre));
      font-weight: 400;
    }

    .paris__question {
      margin: 0;
      padding: 0;
      border: 0;

      legend {
        margin-bottom: var(--espace-2);
        padding: 0;
        font-weight: 650;
      }
    }

    // Les choix passent à la ligne plutôt que de se serrer.
    .paris__choix {
      flex-wrap: wrap;

      .segment {
        flex: 1 0 auto;
        max-width: 100%;
        padding-inline: var(--espace-3);
        text-align: center;
      }
    }
  `,
  host: { class: 'ecran' },
})
export class PriseDeParisComponent {
  readonly paris = input.required<ParisDuJeu>();

  private readonly joueurs = inject(JoueursService);
  private readonly horloge = inject(HORLOGE);

  /**
   * Heure de l'arrivée sur l'écran « Passe le téléphone à… » : à l'ouverture des paris, puis à
   * chaque « C’est parié ». Le second toucher d'un double toucher (sur « Lancer la partie » ou sur
   * « C’est parié ») tombe sur cet écran : il ne doit ni ouvrir les paris du suivant, ni clore
   * ceux des autres.
   */
  private arriveeSurLEcran = this.horloge();

  protected readonly table = computed(() => this.paris().table());
  private readonly parieur = computed(() => this.paris().parieur());
  protected readonly fins = computed(() => this.table()?.fins ?? []);
  protected readonly teinte = computed(() =>
    teinteDuPrenom(this.joueurs.couleurs(), this.parieur() ?? ''),
  );

  // Tout repart de zéro quand le téléphone change de mains : rien ne reste du pari d'avant.
  protected readonly enMain = linkedSignal({ source: this.parieur, computation: () => false });
  protected readonly vainqueur = linkedSignal<string | null, Duelliste | null>({
    source: this.parieur,
    computation: () => null,
  });
  protected readonly dame = linkedSignal<string | null, DameAParier | null>({
    source: this.parieur,
    computation: () => null,
  });
  protected readonly fin = linkedSignal<string | null, FinAParier | null>({
    source: this.parieur,
    computation: () => null,
  });

  protected readonly complet = computed(
    () =>
      this.vainqueur() !== null &&
      this.dame() !== null &&
      (this.fins().length === 0 || this.fin() !== null),
  );

  protected readonly dames = DAMES_A_PARIER;
  protected readonly libelleQuestion = libelleQuestion;
  protected readonly libelleDame = libelleDame;
  protected readonly libelleFin = libelleFin;

  constructor() {
    revenirEnHautAChaqueEcran(computed(() => `${this.parieur()}:${this.enMain()}`));
  }

  protected choisirVainqueur(id: number): void {
    this.vainqueur.set(id === 0 ? 0 : 1);
  }

  protected valider(): void {
    const [vainqueur, dame] = [this.vainqueur(), this.dame()];
    if (vainqueur !== null && dame !== null && this.complet()) {
      this.arriveeSurLEcran = this.horloge();
      this.paris().placer({ vainqueur, dame, fin: this.fin() });
    }
  }

  protected prendreEnMain(): void {
    if (!this.maladresse()) {
      this.enMain.set(true);
    }
  }

  protected clore(): void {
    if (!this.maladresse()) {
      this.paris().clore();
    }
  }

  private maladresse(): boolean {
    return toucherTropRapproche(this.arriveeSurLEcran, this.horloge());
  }
}
