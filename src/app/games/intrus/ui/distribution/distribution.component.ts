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
import { longueurDuPlusLongSegment } from '../../../../shared/ui/papillote/mesure';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import {
  consigneAffichage,
  mentionEnqueteur,
  mentionInseparable,
  mentionIntrus,
} from '../libelles';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

@Component({
  selector: 'app-distribution',
  imports: [PapilloteComponent],
  templateUrl: './distribution.component.html',
  styleUrl: './distribution.component.scss',
  host: {
    class: 'ecran',
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class DistributionComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly mot = input.required<string | null>();
  readonly dindon = input.required<boolean>();
  /** Vrai pour un intrus quand la variante « L'intrus le sait » est choisie. */
  readonly intrus = input.required<boolean>();
  /** Prénom de l'inséparable du joueur, `null` s'il n'en a pas. */
  readonly inseparable = input.required<string | null>();
  /** Vrai pour l'enquêteur, quand ce rôle est en jeu. */
  readonly enqueteur = input.required<boolean>();
  readonly motVu = input.required<boolean>();
  readonly dernier = input.required<boolean>();
  readonly mode = input.required<ModeAffichageMot>();

  readonly vu = output<void>();
  /** Émis à chaque fois que le mot apparaît sur la papillote, une seule fois par apparition. */
  readonly apparition = output<void>();
  readonly suivant = output<void>();

  /** Se referme d'office quand le téléphone passe au joueur suivant. */
  protected readonly ouverte = linkedSignal({ source: this.prenom, computation: () => false });
  protected readonly lettres = computed(() => longueurDuPlusLongSegment(this.mot() ?? ''));
  protected readonly mentionInseparable = computed(() => {
    const prenom = this.inseparable();
    return prenom === null ? null : mentionInseparable(prenom);
  });
  protected readonly mentionIntrus = mentionIntrus();
  protected readonly mentionEnqueteur = mentionEnqueteur();
  protected readonly consigne = computed(() => consigneAffichage(this.mode(), this.ouverte()));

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
    if (!this.motVu()) {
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
