import { Component, computed, input, output, signal } from '@angular/core';
import type { ModeAffichageMot } from '../../../../core/preferences/affichage-mot';
import { dePrenom } from '../../../../shared/ui/format';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/carte/mesure';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { CartesCacheesComponent } from '../../../../shared/ui/cartes-cachees/cartes-cachees.component';
import type { DevinetteEnCours } from '../../session/lecture';
import { AppuiMotComponent } from '../appui-mot/appui-mot.component';
import { enjeuDevinette, regleDuMotJuste } from '../libelles';
import type { AvecTeinte } from '../vue-partie';

/**
 * L'éliminé dit son mot à voix haute, puis le téléphone montre celui des civils et l'on tranche. Si
 * la partie peut continuer, lui seul voit ce mot : un autre joueur aura peut-être à le deviner.
 */
@Component({
  selector: 'app-devinette',
  imports: [AppuiMotComponent, CarteComponent, CartesCacheesComponent],
  templateUrl: './devinette.component.html',
  styleUrl: './devinette.component.scss',
  host: { class: 'ecran' },
})
export class DevinetteComponent {
  readonly devinette = input.required<AvecTeinte<DevinetteEnCours>>();
  readonly mode = input.required<ModeAffichageMot>();

  readonly reponseDite = output<void>();
  /** Vrai pour « C'est ça », faux pour « Ce n'est pas ça ». */
  readonly trancher = output<boolean>();

  protected readonly dePrenom = dePrenom;
  protected readonly regleDuMotJuste = regleDuMotJuste();
  protected readonly verification = computed(() => this.devinette().verification);
  protected readonly enjeu = computed(() =>
    enjeuDevinette(this.devinette().prenom, this.devinette().role),
  );
  protected readonly lettres = computed(() =>
    longueurDuPlusLongSegment(this.verification()?.motCivil ?? ''),
  );

  /** Vérification secrète : la carte est ouverte par le bouton d'appui. */
  protected readonly ouverte = signal(false);
  protected readonly motVu = signal(false);
  protected readonly motVisible = computed(
    () => this.verification()?.pourTous === true || this.ouverte(),
  );
  protected readonly peutTrancher = computed(
    () => this.verification()?.pourTous === true || this.motVu(),
  );
}
