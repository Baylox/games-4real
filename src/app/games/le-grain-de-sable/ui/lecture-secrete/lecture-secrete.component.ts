import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import {
  affichageApres,
  DELAI_MASQUAGE_MS,
  type EvenementAffichage,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import { consigneLecture } from '../libelles';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/**
 * Ce qu'un joueur lit seul, avec le bouton sous la carte : son rôle, puis son écart à chaque essai.
 * Le secret n'existe dans la page que le temps de sa lecture, et l'écran est le même pour tous.
 */
@Component({
  selector: 'app-lecture-secrete',
  imports: [CarteComponent],
  templateUrl: './lecture-secrete.component.html',
  styleUrl: './lecture-secrete.component.scss',
  host: {
    class: 'ecran',
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class LectureSecreteComponent {
  /** Change avec le lecteur : la carte se referme d'office. */
  readonly lecteur = input.required<number>();
  readonly titre = input.required<string>();
  readonly chapeau = input.required<string>();
  readonly legende = input.required<string>();
  readonly secret = input.required<string>();
  /** Ce que l'on lit, dans la consigne du bouton : « ton rôle », « ton écart ». */
  readonly quoi = input.required<string>();
  readonly rappel = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly vu = input.required<boolean>();
  readonly libelleSuite = input.required<string>();
  readonly mode = input.required<ModeAffichageMot>();

  readonly lu = output<void>();
  /** Émis la première fois que le secret apparaît : le téléphone vibre, mais pas quand on relit. */
  readonly apparition = output<void>();
  readonly suivant = output<void>();

  protected readonly ouverte = linkedSignal({ source: this.lecteur, computation: () => false });
  protected readonly consigne = computed(() =>
    consigneLecture(this.mode(), this.ouverte(), this.quoi()),
  );
  /** Tout le secret sur une ligne si possible : la taille se calcule sur sa longueur entière. */
  protected readonly lettres = computed(() => this.secret().length);

  private minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.minuterie));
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
    if (!this.vu()) {
      this.apparition.emit();
      this.lu.emit();
    }
    if (this.mode() === 'toucher') {
      this.minuterie = setTimeout(() => this.appliquer('delai'), DELAI_MASQUAGE_MS);
    }
  }

  protected passer(): void {
    this.appliquer('suivant');
    this.suivant.emit();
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
