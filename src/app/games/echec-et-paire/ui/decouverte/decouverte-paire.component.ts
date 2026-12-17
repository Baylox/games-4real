import { Component, computed, input, linkedSignal, output } from '@angular/core';
import {
  affichageApres,
  type EvenementAffichage,
} from '../../../../core/preferences/affichage-mot';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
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
 * n'existe dans la page que tant qu'on garde le doigt sur le bouton sous la papillote, quel que
 * soit le réglage d'affichage du mot : un simple toucher ne la montre pas.
 */
@Component({
  selector: 'app-decouverte-paire',
  imports: [PapilloteComponent],
  template: `
    @if (!enMain()) {
      <header class="ecran__entete">
        <h1 class="decouverte__titre" data-testid="titre-passage">{{ titrePassage() }}</h1>
        <p class="chapeau">{{ chapeauPassage() }}</p>
      </header>

      <div class="decouverte__scene">
        <app-papillote taille="moyenne" [teinte]="teinte()" />
      </div>

      <div class="zone-pouce">
        <button
          type="button"
          class="bouton bouton--principal bouton-geant"
          (click)="cEstMoi.emit()"
        >
          C’est moi
        </button>
      </div>
    } @else {
      <header class="ecran__entete">
        <h1 class="decouverte__titre" data-testid="titre-lecture">{{ titreLecture() }}</h1>
        <p class="chapeau">{{ chapeauLecture }}</p>
      </header>

      <div class="decouverte__zone">
        <app-papillote [teinte]="teinte()" [ouverte]="ouverte()">
          @if (ouverte() && secret(); as texte) {
            <span class="petit-papier__legende">{{ legende }}</span>
            <span class="mot-secret" data-testid="paire-secrete" [style.--lettres]="texte.length">{{
              texte
            }}</span>
          }
        </app-papillote>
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
  protected readonly chapeauLecture = chapeauLecture();
  protected readonly consigne = computed(() => consigneLecture(this.ouverte()));
  protected readonly legende = legendeSecret();
  protected readonly secret = computed(() => {
    const paire = this.paire();
    return paire === null ? null : texteSecret(paire);
  });

  protected appliquer(evenement: EvenementAffichage): void {
    const ouverte = affichageApres('maintenir', this.ouverte(), evenement);
    if (ouverte === this.ouverte()) {
      return;
    }
    this.ouverte.set(ouverte);
    if (ouverte) {
      this.vue.set(true);
      this.apparition.emit();
    }
  }

  protected terminer(): void {
    this.appliquer('suivant');
    this.vu.emit();
  }

  protected surToucheEnfoncee(evenement: KeyboardEvent): void {
    if (estToucheDAppui(evenement)) {
      evenement.preventDefault();
      this.appliquer('touche-enfoncee');
    }
  }

  protected surToucheRelachee(evenement: KeyboardEvent): void {
    if (estToucheDAppui(evenement)) {
      evenement.preventDefault();
      this.appliquer('touche-relachee');
    }
  }
}
