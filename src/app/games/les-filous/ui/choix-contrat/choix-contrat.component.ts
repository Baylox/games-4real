import { Component, inject, input, linkedSignal, output } from '@angular/core';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import type { Contrat, Offre } from '../../domaine/types';
import { ContratComponent } from '../contrat/contrat.component';
import { consigneDuContrat } from '../libelles';
import { PassageComponent } from '../passage/passage.component';
import { SessionFilousStore } from '../session-filous.store';
import type { JoueurAffiche } from '../vue-partie';

/** Le joueur dévoile ses deux contrats, en touche un, puis le garde. Mêmes gestes pour tous. */
@Component({
  selector: 'app-choix-contrat',
  imports: [ContratComponent, PassageComponent],
  templateUrl: './choix-contrat.component.html',
  styleUrl: './choix-contrat.component.scss',
  host: { class: 'ecran' },
})
export class ChoixContratComponent {
  /** Identifie l'écran : l'offre se referme dès qu'elle change. */
  readonly cle = input.required<string>();
  readonly numero = input.required<number>();
  readonly joueur = input.required<JoueurAffiche>();
  readonly voisin = input.required<string>();
  readonly offre = input.required<Offre>();

  readonly choisi = output<Contrat>();

  protected readonly devoile = linkedSignal<string, boolean>({
    source: this.cle,
    computation: () => false,
  });
  protected readonly selection = linkedSignal<string, Contrat | null>({
    source: this.cle,
    computation: () => null,
  });

  private readonly store = inject(SessionFilousStore);

  constructor() {
    // Chaque temps de l'écran s'ouvre en haut, comme un nouvel écran.
    revenirEnHautAChaqueEcran(() => `${this.cle()}:${this.devoile()}`);
  }

  protected consigne(contrat: Contrat): string {
    return consigneDuContrat(contrat, this.voisin());
  }

  protected garder(): void {
    const contrat = this.selection();
    if (contrat !== null) {
      this.choisi.emit(contrat);
    }
  }

  /** « C’est moi » : un double toucher venu de l'écran précédent ne dévoile rien. */
  protected devoiler(): void {
    if (this.store.toucherAccepte()) {
      this.devoile.set(true);
    }
  }
}
