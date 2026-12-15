import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { rappelDeLaPartie, type RolesEnJeu } from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-indices',
  imports: [PapilloteComponent],
  templateUrl: './indices.component.html',
  styleUrl: './indices.component.scss',
  host: { class: 'ecran' },
})
export class IndicesComponent {
  readonly tour = input.required<number>();
  readonly ordre = input.required<readonly JoueurAffiche[]>();
  readonly rappel = input.required<RolesEnJeu | null>();
  readonly contrainte = input.required<string | null>();

  readonly voter = output<void>();

  protected readonly lignesDuRappel = computed(() => {
    const roles = this.rappel();
    return roles === null ? [] : rappelDeLaPartie(roles);
  });
}
