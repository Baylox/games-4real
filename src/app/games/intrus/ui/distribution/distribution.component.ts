import { Component, computed, input, linkedSignal, output } from '@angular/core';
import type { ModeAffichageMot } from '../../../../core/preferences/affichage-mot';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/carte/mesure';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import { AppuiMotComponent } from '../appui-mot/appui-mot.component';
import { mentionEnqueteur, mentionInseparable, mentionIntrus } from '../libelles';

@Component({
  selector: 'app-distribution',
  imports: [AppuiMotComponent, CarteComponent],
  templateUrl: './distribution.component.html',
  styleUrl: './distribution.component.scss',
  host: { class: 'ecran' },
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
  /** L'instant où l'écran est arrivé : un appui sur le mot trop tôt après est ignoré. */
  readonly arriveeEcran = input<number | undefined>(undefined);

  readonly vu = output<void>();
  /** Émis la première fois que le mot apparaît : le téléphone vibre, mais pas quand on relit. */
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

  protected surApparition(): void {
    if (!this.motVu()) {
      this.apparition.emit();
      this.vu.emit();
    }
  }

  protected passer(): void {
    this.ouverte.set(false);
    this.suivant.emit();
  }
}
