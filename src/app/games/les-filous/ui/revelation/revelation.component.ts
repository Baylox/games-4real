import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import {
  contratEnBref,
  formaterPlis,
  libelleVerdict,
  nomDuContrat,
  texteDuVerdict,
} from '../libelles';
import { PictogrammeComponent } from '../pictogramme/pictogramme.component';
import type { LigneDeManche } from '../vue-partie';

/** Un contrat dévoilé devant toute la table, et son verdict. */
@Component({
  selector: 'app-revelation-filous',
  imports: [CarteComponent, PictogrammeComponent],
  templateUrl: './revelation.component.html',
  styleUrl: './revelation.component.scss',
  host: { class: 'ecran' },
})
export class RevelationFilousComponent {
  readonly ligne = input.required<LigneDeManche>();
  readonly dernier = input.required<boolean>();

  readonly suite = output<void>();

  protected readonly titre = computed(
    () => `${this.ligne().joueur.prenom} avait ${nomDuContrat(this.ligne().contrat)}`,
  );
  protected readonly bref = computed(() =>
    contratEnBref(this.ligne().contrat, this.ligne().voisin),
  );
  protected readonly plis = computed(
    () => `${this.ligne().joueur.prenom} a ramassé ${formaterPlis(this.ligne().plis)}.`,
  );
  protected readonly verdict = computed(() => libelleVerdict(this.ligne().verdict));
  protected readonly raison = computed(() =>
    texteDuVerdict(this.ligne().verdict, this.ligne().devins),
  );
}
