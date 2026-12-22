import { Component, computed, input } from '@angular/core';
import type { Contrat } from '../../domaine/types';
import { nomDuContrat } from '../libelles';
import { PictogrammeComponent } from '../pictogramme/pictogramme.component';

/** Un contrat : son pictogramme, son nom et une phrase. Toujours présenté ainsi, à chaque écran. */
@Component({
  selector: 'app-contrat',
  imports: [PictogrammeComponent],
  template: `
    <app-pictogramme [contrat]="contrat()" />
    <span class="contrat__texte">
      <span class="contrat__nom">{{ nom() }}</span
      >&ngsp;<span class="contrat__phrase">{{ texte() }}</span>
    </span>
  `,
  styleUrl: './contrat.component.scss',
})
export class ContratComponent {
  readonly contrat = input.required<Contrat>();
  readonly texte = input.required<string>();

  protected readonly nom = computed(() => nomDuContrat(this.contrat()));
}
