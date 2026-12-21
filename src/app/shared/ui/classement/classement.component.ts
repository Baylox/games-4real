import { Component, input } from '@angular/core';
import type { LigneClassement } from '../../../core/scores/scores';
import { formaterPoints } from '../format';
import { CarteComponent } from '../carte/carte.component';
import type { Teinte } from '../teintes';

export interface LigneClassementAffichee extends LigneClassement {
  readonly teinte: Teinte;
}

@Component({
  selector: 'app-classement',
  imports: [CarteComponent],
  templateUrl: './classement.component.html',
  styleUrl: './classement.component.scss',
})
export class ClassementComponent {
  readonly lignes = input.required<readonly LigneClassementAffichee[]>();

  protected readonly formaterPoints = formaterPoints;
}
