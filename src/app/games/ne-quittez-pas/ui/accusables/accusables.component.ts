import { Component, computed, input } from '@angular/core';
import { accusationAttendue } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import type { JoueurAffiche } from '../vue-partie';

/** « Accusez une personne : Alice, Bruno ou Chloé. » : les seules qu'on peut accuser, par leur nom. */
@Component({
  selector: 'app-accusables',
  imports: [PrenomComponent],
  template: `
    {{ attendue().debut }}
    @for (joueur of joueurs(); track joueur.id; let dernier = $last) {
      @if (dernier) {
        {{ attendue().liaison }}
      }
      <span><app-prenom [joueur]="joueur" />{{ ponctuation($index) }}</span
      >&ngsp;
    }
  `,
})
export class AccusablesComponent {
  readonly vols = input.required<number>();
  readonly joueurs = input.required<readonly JoueurAffiche[]>();

  protected readonly attendue = computed(() => accusationAttendue(this.vols()));

  /** Une virgule entre les prénoms, rien avant « ou », un point au bout. */
  protected ponctuation(rang: number): string {
    const apres = this.joueurs().length - 1 - rang;
    return apres === 0 ? '.' : apres === 1 ? '' : ',';
  }
}
