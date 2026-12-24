import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { VoixService } from '../../../core/voix/voix.service';
import type { ExempleDePartie, LigneDeRegle, ReglesDuJeu } from './regles';

/**
 * « Les règles du jeu », repliées sur l'écran de configuration. Dépliées, elles donnent l'essentiel :
 * le but, puis les étapes. Les détails et l'exemple se déplient à leur tour.
 */
@Component({
  selector: 'app-regles',
  templateUrl: './regles.component.html',
  styleUrl: './regles.component.scss',
})
export class ReglesComponent {
  protected readonly voix = inject(VoixService);

  readonly regles = input.required<ReglesDuJeu>();
  readonly exemple = input<ExempleDePartie | null>(null);

  /** L'essentiel seulement : le but et les étapes. */
  protected readonly aLire = computed(() => [this.regles().but, ...this.regles().etapes]);
  private readonly ouvertes = signal(false);

  constructor() {
    effect(() => {
      if (this.ouvertes()) {
        const textes = this.aLire();
        // Hors suivi : la préparation lit et change la liste des sons, l'effet tournerait en boucle.
        untracked(() => void this.voix.preparer(textes));
      }
    });
    inject(DestroyRef).onDestroy(() => this.voix.arreter());
  }

  protected ecouterOuArreter(): void {
    if (this.voix.enLecture()) {
      this.voix.arreter();
      return;
    }
    this.voix.lire(this.aLire());
  }

  /** Règles repliées, lecture finie. */
  protected surBascule(evenement: Event): void {
    const { open } = evenement.target as HTMLDetailsElement;
    this.ouvertes.set(open);
    if (!open) {
      this.voix.arreter();
    }
  }

  protected nomDe(ligne: LigneDeRegle): string | null {
    return typeof ligne === 'string' ? null : ligne.nom;
  }

  protected texteDe(ligne: LigneDeRegle): string {
    return typeof ligne === 'string' ? ligne : ligne.texte;
  }
}
