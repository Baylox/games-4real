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
import { HORLOGE } from '../../../../core/horloge.token';
import { toucherTropRapproche } from '../../../../core/toucher/toucher';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import {
  chapeauRole,
  consigneLecture,
  consigneRole,
  libelleSuiteRole,
  texteRole,
  titrePassage,
} from '../libelles';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/**
 * Le téléphone passe entre les quatre joueurs : chacun lit son rôle avec le bouton sous la carte.
 * Le rôle n'existe dans la page que le temps de sa lecture ; taupe ou non, l'écran, les gestes et
 * la vibration sont les mêmes.
 */
@Component({
  selector: 'app-role-taupe',
  imports: [CarteComponent],
  templateUrl: './role-taupe.component.html',
  styleUrl: './role-taupe.component.scss',
  host: {
    class: 'ecran',
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class RoleTaupeComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly taupe = input.required<boolean>();
  readonly vu = input.required<boolean>();
  readonly dernier = input.required<boolean>();
  readonly mode = input.required<ModeAffichageMot>();
  /**
   * L'instant où l'écran est arrivé, `undefined` s'il est inconnu. Un appui qui suit cet instant
   * de trop près est le second toucher d'un double toucher sur le bouton de l'écran précédent :
   * il n'ouvre pas la carte.
   */
  readonly arriveeEcran = input<number | undefined>(undefined);

  readonly lu = output<void>();
  /** Émis la première fois que le rôle apparaît : le téléphone vibre, mais pas quand on relit. */
  readonly apparition = output<void>();
  readonly suivant = output<void>();

  /** Se referme d'office quand le téléphone passe au joueur suivant. */
  protected readonly ouverte = linkedSignal({ source: this.prenom, computation: () => false });

  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly chapeau = computed(() => chapeauRole(this.prenom()));
  protected readonly consigne = computed(() => consigneLecture(this.mode(), this.ouverte()));
  protected readonly libelleSuite = computed(() => libelleSuiteRole(this.dernier()));
  protected readonly devoir = computed(() => consigneRole(this.taupe()));
  protected readonly role = computed(() => texteRole(this.taupe()));
  /** Tout le rôle sur une ligne si possible : la taille se calcule sur sa longueur entière. */
  protected readonly lettres = computed(() => this.role().length);

  private readonly horloge = inject(HORLOGE);
  private minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.minuterie));
  }

  protected appliquer(evenement: EvenementAffichage): void {
    const ouverte = affichageApres(this.mode(), this.ouverte(), evenement);
    if (ouverte === this.ouverte() || (ouverte && this.appuiTropTot())) {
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

  private appuiTropTot(): boolean {
    const arrivee = this.arriveeEcran();
    return arrivee !== undefined && toucherTropRapproche(arrivee, this.horloge());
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
