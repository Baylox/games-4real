import { Component, computed, input, output } from '@angular/core';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import {
  consigneApresRevelation,
  libellePlace,
  libelleSuiteRevelation,
  texteBonus,
  titreRevelation,
} from '../libelles';
import type { PlaceAffichee } from '../vue-partie';

/** Les numéros sont dévoilés, dans l'ordre choisi par le capitaine. */
@Component({
  selector: 'app-revelation-numeros',
  imports: [PapilloteComponent],
  templateUrl: './revelation-numeros.component.html',
  styleUrl: './revelation-numeros.component.scss',
  host: { class: 'ecran' },
})
export class RevelationNumerosComponent {
  readonly places = input.required<readonly PlaceAffichee[]>();
  readonly bienPlaces = input.required<number>();
  readonly sansFaute = input.required<boolean>();
  readonly bonus = input.required<number>();
  readonly capitaine = input.required<string>();
  /** `null` après la dernière manche. */
  readonly capitaineSuivant = input.required<string | null>();
  readonly derniere = input.required<boolean>();

  readonly suite = output<void>();

  protected readonly titre = computed(() =>
    titreRevelation(this.bienPlaces(), this.places().length),
  );
  protected readonly texteBonus = computed(() =>
    texteBonus(this.capitaine(), this.sansFaute(), this.bonus()),
  );
  protected readonly consigne = computed(() => consigneApresRevelation(this.capitaineSuivant()));
  protected readonly libelleSuite = computed(() => libelleSuiteRevelation(this.derniere()));
  protected readonly libellePlace = libellePlace;
  protected readonly formaterPoints = formaterPoints;
}
