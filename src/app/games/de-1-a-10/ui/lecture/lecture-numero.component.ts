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
import { chapeauLecture, consigneLecture, libelleSuiteLecture, titreLecture } from '../libelles';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/**
 * Le téléphone passe de main en main : chacun lit son numéro avec le bouton sous la papillote.
 * Le numéro n'existe dans la page que le temps de sa lecture.
 */
@Component({
  selector: 'app-lecture-numero',
  imports: [PapilloteComponent],
  templateUrl: './lecture-numero.component.html',
  styleUrl: './lecture-numero.component.scss',
  host: {
    class: 'ecran',
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class LectureNumeroComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly numero = input.required<number>();
  readonly numeroVu = input.required<boolean>();
  readonly dernier = input.required<boolean>();
  readonly capitaine = input.required<boolean>();
  readonly mode = input.required<ModeAffichageMot>();

  readonly vu = output<void>();
  readonly suivant = output<void>();

  /** Se referme d'office quand le téléphone passe au joueur suivant. */
  protected readonly ouverte = linkedSignal({ source: this.prenom, computation: () => false });

  protected readonly titre = computed(() => titreLecture(this.prenom()));
  protected readonly chapeau = computed(() => chapeauLecture(this.prenom(), this.capitaine()));
  protected readonly consigne = computed(() => consigneLecture(this.mode(), this.ouverte()));
  protected readonly libelleSuite = computed(() => libelleSuiteLecture(this.dernier()));
  /** Nombre de chiffres, pour dimensionner le numéro sur le petit papier. */
  protected readonly chiffres = computed(() => String(this.numero()).length);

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
    if (!this.numeroVu()) {
      this.vu.emit();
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
