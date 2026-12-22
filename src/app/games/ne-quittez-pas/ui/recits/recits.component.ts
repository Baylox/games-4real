import { Component, input } from '@angular/core';
import { PrenomComponent } from '../prenom/prenom.component';
import { TuyauComponent } from '../tuyau/tuyau.component';
import type { RecitsAffiches } from '../vue-partie';

/** Ce que la table a entendu : il reste affiché, personne n'a rien à retenir. */
@Component({
  selector: 'app-recits',
  imports: [PrenomComponent, TuyauComponent],
  template: `
    <h2 id="titre-recits" class="recits__titre">Les récits</h2>
    <ul class="recits" role="list" aria-labelledby="titre-recits">
      @for (ligne of entendu().recits; track ligne.joueur.id) {
        <li class="recits__ligne" data-testid="recit">
          <p><app-prenom [joueur]="ligne.joueur" />&ngsp;a dit&nbsp;:</p>
          <app-tuyau [tuyau]="ligne.recit" />
        </li>
      }
      @if (entendu().repondeur; as message) {
        <li class="recits__ligne" data-testid="recit-repondeur">
          <p>Le répondeur, toujours vrai&nbsp;:</p>
          <app-tuyau [tuyau]="message" />
        </li>
      }
    </ul>
  `,
  styleUrl: './recits.component.scss',
  host: { class: 'section' },
})
export class RecitsComponent {
  readonly entendu = input.required<RecitsAffiches>();
}
