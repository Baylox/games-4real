import { Component } from '@angular/core';
import { CONTRATS } from '../../domaine/contrats';
import { ContratComponent } from '../contrat/contrat.component';
import { consigneDuContrat } from '../libelles';

/** La liste que tout le monde connaît : la même pour tous, sans rien de particulier à personne. */
@Component({
  selector: 'app-liste-des-contrats',
  imports: [ContratComponent],
  template: `
    <ul role="list" aria-label="Les contrats">
      @for (contrat of contrats; track contrat.id) {
        <li>
          <app-contrat data-testid="contrat" [contrat]="contrat.id" [texte]="contrat.consigne" />
        </li>
      }
    </ul>
    <p>Ton voisin, c’est le joueur juste après toi dans l’ordre affiché.</p>
  `,
  styleUrl: './liste-des-contrats.component.scss',
})
export class ListeDesContratsComponent {
  protected readonly contrats = CONTRATS.map((id) => ({ id, consigne: consigneDuContrat(id) }));
}
