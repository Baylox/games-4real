import { Component, computed, DestroyRef, inject, input, model, output } from '@angular/core';
import {
  affichageApres,
  DELAI_MASQUAGE_MS,
  type EvenementAffichage,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { HORLOGE } from '../../../../core/horloge.token';
import { toucherTropRapproche } from '../../../../core/toucher/toucher';
import { consigneAffichage } from '../libelles';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/** Le bouton sous la carte qui montre un mot secret, maintenu ou touché selon la préférence. */
@Component({
  selector: 'app-appui-mot',
  templateUrl: './appui-mot.component.html',
  styleUrl: './appui-mot.component.scss',
  host: {
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class AppuiMotComponent {
  readonly mode = input.required<ModeAffichageMot>();
  /** Ce que le bouton montre, dans sa consigne. */
  readonly objet = input('ton mot');
  readonly ouverte = model.required<boolean>();
  /**
   * L'instant où l'écran est arrivé, `undefined` s'il est inconnu. Un appui qui suit cet instant
   * de trop près est le second toucher d'un double toucher sur le bouton de l'écran précédent :
   * il ne montre rien.
   */
  readonly arriveeEcran = input<number | undefined>(undefined);
  /** Émis à chaque fois que le mot apparaît sur la carte, une seule fois par apparition. */
  readonly apparition = output<void>();

  protected readonly consigne = computed(() =>
    consigneAffichage(this.mode(), this.ouverte(), this.objet()),
  );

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
    this.apparition.emit();
    if (this.mode() === 'toucher') {
      this.minuterie = setTimeout(() => this.appliquer('delai'), DELAI_MASQUAGE_MS);
    }
  }

  private appuiTropTot(): boolean {
    const arrivee = this.arriveeEcran();
    return arrivee !== undefined && toucherTropRapproche(arrivee, this.horloge());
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
