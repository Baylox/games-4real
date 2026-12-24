import { Component, inject, input, linkedSignal, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { CONTRATS } from '../../domaine/contrats';
import type { Accusation, Contrat } from '../../domaine/types';
import { ContratComponent } from '../contrat/contrat.component';
import { contratEnBref, formaterPlis, libelleAnnonce } from '../libelles';
import { PassageComponent } from '../passage/passage.component';
import { SessionFilousStore } from '../session-filous.store';
import type { Cible, JoueurAffiche } from '../vue-partie';

/** En secret : un joueur, puis le contrat qu'on lui prête. Mêmes gestes pour tous. */
@Component({
  selector: 'app-accusation',
  imports: [CarteComponent, ContratComponent, PassageComponent],
  templateUrl: './accusation.component.html',
  styleUrl: './accusation.component.scss',
  host: { class: 'ecran' },
})
export class AccusationComponent {
  /** Identifie l'écran : tout ce qui a été touché s'oublie dès qu'elle change. */
  readonly cle = input.required<string>();
  readonly numero = input.required<number>();
  readonly joueur = input.required<JoueurAffiche>();
  readonly cibles = input.required<readonly Cible[]>();

  readonly accuse = output<Accusation>();

  protected readonly pret = linkedSignal<string, boolean>({
    source: this.cle,
    computation: () => false,
  });
  protected readonly cible = linkedSignal<string, Cible | null>({
    source: this.cle,
    computation: () => null,
  });
  protected readonly contrat = linkedSignal<Cible | null, Contrat | null>({
    source: this.cible,
    computation: () => null,
  });

  protected readonly formaterPlis = formaterPlis;
  protected readonly libelleAnnonce = libelleAnnonce;
  protected readonly formaterPoints = formaterPoints;
  /** Les mêmes pour tous : l'écran ne dit pas lesquels sont remplis. */
  protected readonly contrats = CONTRATS;
  protected readonly contratEnBref = contratEnBref;

  private readonly store = inject(SessionFilousStore);

  constructor() {
    // Chaque temps de l'écran s'ouvre en haut, comme un nouvel écran.
    revenirEnHautAChaqueEcran(() => `${this.cle()}:${this.pret()}:${this.cible()?.id ?? ''}`);
  }

  protected accuser(): void {
    const [cible, contrat] = [this.cible(), this.contrat()];
    if (cible !== null && contrat !== null) {
      this.accuse.emit({ cible: cible.id, contrat });
    }
  }

  /** « C’est moi » : un double toucher venu de l'écran précédent ne dévoile rien. */
  protected devoiler(): void {
    if (this.store.toucherAccepte()) {
      this.pret.set(true);
    }
  }
}
