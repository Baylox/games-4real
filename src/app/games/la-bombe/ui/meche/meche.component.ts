import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import { BombeComponent } from '../bombe/bombe.component';
import { annonceDemiTour, annonceSuivant, libelleManche, tourDe } from '../libelles';

/**
 * La mèche brûle. Cet écran ne reçoit ni l'heure de l'explosion ni le temps écoulé : il affiche
 * le thème, le joueur en cours et le bouton « Passé ! », rien qui puisse trahir le temps restant.
 */
@Component({
  selector: 'app-meche',
  imports: [BombeComponent, PapilloteComponent],
  templateUrl: './meche.component.html',
  styleUrl: './meche.component.scss',
  host: { class: 'ecran', 'data-testid': 'ecran-meche' },
})
export class MecheComponent {
  readonly theme = input.required<string>();
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly suivant = input.required<string>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();
  /** Le « Passé ! » qui a amené le téléphone a inversé le sens du passage. */
  readonly demiTour = input(false);
  /** Manche de départage : ceux qui la jouent. */
  readonly departage = input<readonly string[] | undefined>(undefined);

  readonly passe = output<void>();

  protected readonly tour = computed(() => tourDe(this.prenom()));
  protected readonly annonceDemiTour = annonceDemiTour();
  protected readonly annonce = computed(() => annonceSuivant(this.suivant()));
  protected readonly libelleManche = computed(() =>
    libelleManche(this.manche(), this.manches(), this.departage() !== undefined),
  );
}
