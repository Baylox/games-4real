import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  contentChild,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
  TemplateRef,
} from '@angular/core';
import {
  affichageApres,
  DELAI_MASQUAGE_MS,
  type EvenementAffichage,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import { SessionFaussairesStore } from '../session-faussaires.store';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/**
 * Une carte à lire en secret avec le bouton placé dessous, puis le bouton pour continuer. Le contenu,
 * donné par un `ng-template`, n'existe dans la page que le temps de la lecture ; hors de la carte,
 * l'écran est le même pour tous.
 */
@Component({
  selector: 'app-carte-secrete',
  imports: [CarteComponent, NgTemplateOutlet],
  templateUrl: './carte-secrete.component.html',
  styleUrl: './carte-secrete.component.scss',
  host: {
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class CarteSecreteComponent {
  /** Identifie le secret : la carte se referme d'office dès qu'il change. */
  readonly cle = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly vu = input.required<boolean>();
  readonly mode = input.required<ModeAffichageMot>();
  readonly consigneFermee = input.required<string>();
  readonly consigneOuverte = input.required<string>();
  readonly libelleSuite = input.required<string>();

  /** Émis la première fois que le secret apparaît : le téléphone vibre, mais pas quand on relit. */
  readonly lu = output<void>();
  readonly suivant = output<void>();

  protected readonly contenu = contentChild.required(TemplateRef);
  protected readonly ouverte = linkedSignal({ source: this.cle, computation: () => false });

  private readonly store = inject(SessionFaussairesStore);
  private minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.minuterie));
  }

  protected appliquer(evenement: EvenementAffichage): void {
    const ouverte = affichageApres(this.mode(), this.ouverte(), evenement);
    if (ouverte === this.ouverte()) {
      return;
    }
    // Un double toucher venu de l'écran précédent n'ouvre pas la carte du joueur suivant.
    if (ouverte && !this.store.toucherAccepte()) {
      return;
    }
    clearTimeout(this.minuterie);
    this.ouverte.set(ouverte);
    if (!ouverte) {
      return;
    }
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
