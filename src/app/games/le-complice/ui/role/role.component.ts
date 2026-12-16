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
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import {
  chapeauRole,
  consigneLecture,
  legendeRole,
  libelleManche,
  libelleSuiteRole,
  texteRole,
  titrePassage,
} from '../libelles';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/**
 * Le téléphone fait le tour de la table : chacun lit son rôle avec le bouton sous la papillote.
 * Le rôle n'existe dans la page que le temps de sa lecture.
 */
@Component({
  selector: 'app-role',
  imports: [PapilloteComponent],
  templateUrl: './role.component.html',
  styleUrl: './role.component.scss',
  host: {
    class: 'ecran',
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class RoleComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly complice = input.required<boolean>();
  readonly vu = input.required<boolean>();
  readonly dernier = input.required<boolean>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();
  readonly mode = input.required<ModeAffichageMot>();

  readonly lu = output<void>();
  /** Émis à chaque fois que le rôle apparaît, une seule fois par apparition. */
  readonly apparition = output<void>();
  readonly suivant = output<void>();

  /** Se referme d'office quand le téléphone passe au joueur suivant. */
  protected readonly ouverte = linkedSignal({ source: this.prenom, computation: () => false });

  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly chapeau = computed(() => chapeauRole(this.prenom()));
  protected readonly consigne = computed(() => consigneLecture(this.mode(), this.ouverte()));
  protected readonly libelleSuite = computed(() => libelleSuiteRole(this.dernier()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));
  protected readonly role = computed(() => texteRole(this.complice()));
  protected readonly legende = legendeRole();
  /** Tout le rôle sur une ligne si possible : la taille se calcule sur sa longueur entière. */
  protected readonly lettres = computed(() => this.role().length);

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
    this.apparition.emit();
    if (!this.vu()) {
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
