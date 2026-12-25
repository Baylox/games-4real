import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  untracked,
} from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import {
  affichageApres,
  DELAI_MASQUAGE_MS,
  type EvenementAffichage,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { toucherTropRapproche } from '../../../../core/toucher/toucher';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import type { Piece } from '../../domaine/types';
import {
  chapeauLecture,
  chapeauPassage,
  consigneLecture,
  legendeSecret,
  texteSecret,
  titreLecture,
  titrePassage,
} from '../libelles';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/**
 * Chacun découvre sa paire : « Passe le téléphone à … », « C’est moi », puis la paire, qui
 * n'existe dans la page que le temps de sa lecture, avec le bouton sous la carte : tant qu'on
 * garde le doigt appuyé, ou entre deux touchers, selon le réglage d'affichage du mot.
 * « C’est moi » ignore un toucher arrivé trop tôt après l'écran de passage : le second toucher
 * d'un double toucher sur le bouton d'avant n'ouvre pas la paire du joueur suivant.
 */
@Component({
  selector: 'app-decouverte-paire',
  imports: [CarteComponent],
  template: `
    @if (!enMain()) {
      <header class="ecran__entete">
        <h1 class="decouverte__titre" data-testid="titre-passage">{{ titrePassage() }}</h1>
        <p class="chapeau">{{ chapeauPassage() }}</p>
      </header>

      <div class="decouverte__scene">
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
      </div>
    } @else {
      <header class="ecran__entete">
        <h1 class="decouverte__titre" data-testid="titre-lecture">{{ titreLecture() }}</h1>
        <p class="chapeau">{{ chapeauLecture() }}</p>
      </header>

      <div class="decouverte__zone">
        <app-carte [teinte]="teinte()" [ouverte]="ouverte()">
          @if (ouverte() && secret(); as texte) {
            <span class="face-carte__legende">{{ legende }}</span>
            <span class="mot-secret" data-testid="paire-secrete" [style.--lettres]="texte.length">{{
              texte
            }}</span>
          }
        </app-carte>
      </div>

      <div class="zone-pouce decouverte__pouce">
        <button
          type="button"
          class="decouverte__appui"
          data-testid="bouton-mot"
          [attr.aria-pressed]="ouverte()"
          (pointerdown)="appliquer('appui')"
          (pointerup)="appliquer('relachement')"
          (pointercancel)="appliquer('relachement')"
          (pointerleave)="appliquer('relachement')"
          (click)="appliquer('toucher')"
          (keydown)="surToucheEnfoncee($event)"
          (keyup)="surToucheRelachee($event)"
          (blur)="appliquer('perte-de-focus')"
          (contextmenu)="$event.preventDefault()"
        >
          {{ consigne() }}
        </button>
        <button
          type="button"
          class="bouton bouton--principal"
          [disabled]="!vue()"
          (click)="terminer()"
        >
          J’ai vu ma paire
        </button>
      </div>
    }
  `,
  styleUrl: './decouverte-paire.component.scss',
  host: {
    class: 'ecran',
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class DecouvertePaireComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly enMain = input.required<boolean>();
  /** La paire du joueur qui tient le téléphone ; `null` avant « C’est moi ». */
  readonly paire = input.required<Piece | null>();
  readonly mode = input.required<ModeAffichageMot>();

  readonly cEstMoi = output<void>();
  /** Émis à chaque fois que la paire apparaît. */
  readonly apparition = output<void>();
  readonly vu = output<void>();

  /** L'étape de la découverte : elle ne change que quand le téléphone change de mains. */
  private readonly etape = computed(() => `${this.prenom()}:${this.enMain()}`);
  /** Se referme d'office quand le téléphone change de mains. */
  protected readonly ouverte = linkedSignal({ source: this.etape, computation: () => false });
  /** « J’ai vu ma paire » attend que la paire soit apparue au moins une fois. */
  protected readonly vue = linkedSignal({ source: this.etape, computation: () => false });

  protected readonly titrePassage = computed(() => titrePassage(this.prenom()));
  protected readonly chapeauPassage = computed(() => chapeauPassage(this.prenom()));
  protected readonly titreLecture = computed(() => titreLecture(this.prenom()));
  protected readonly chapeauLecture = computed(() => chapeauLecture(this.mode()));
  protected readonly consigne = computed(() => consigneLecture(this.mode(), this.ouverte()));
  protected readonly legende = legendeSecret();
  protected readonly secret = computed(() => {
    const paire = this.paire();
    return paire === null ? null : texteSecret(paire);
  });

  private readonly horloge = inject(HORLOGE);
  /** L'instant où l'étape en cours est arrivée à l'écran. */
  private arriveeDeLEtape = this.horloge();
  private minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.minuterie));
    effect(() => {
      this.etape();
      this.arriveeDeLEtape = untracked(() => this.horloge());
    });
  }

  protected prendreEnMain(): void {
    if (!toucherTropRapproche(this.arriveeDeLEtape, this.horloge())) {
      this.cEstMoi.emit();
    }
  }

  protected appliquer(evenement: EvenementAffichage): void {
    const ouverte = affichageApres(this.mode(), this.ouverte(), evenement);
    if (ouverte === this.ouverte()) {
      return;
    }
    clearTimeout(this.minuterie);
    this.ouverte.set(ouverte);
    if (!ouverte) {
      return;
    }
    this.vue.set(true);
    this.apparition.emit();
    if (this.mode() === 'toucher') {
      this.minuterie = setTimeout(() => this.appliquer('delai'), DELAI_MASQUAGE_MS);
    }
  }

  protected terminer(): void {
    this.appliquer('suivant');
    this.vu.emit();
  }

  // Au clavier, le mode toucher passe par le clic natif du bouton (Entrée ou Espace).
  protected surToucheEnfoncee(evenement: KeyboardEvent): void {
    if (this.mode() === 'maintenir' && estToucheDAppui(evenement)) {
      evenement.preventDefault();
      this.appliquer('touche-enfoncee');
    }
  }

  protected surToucheRelachee(evenement: KeyboardEvent): void {
    if (this.mode() === 'maintenir' && estToucheDAppui(evenement)) {
      evenement.preventDefault();
      this.appliquer('touche-relachee');
    }
  }
}
