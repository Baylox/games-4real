import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/carte/mesure';
import type { Format } from '../../domaine/format';
import type { Camp } from '../../domaine/types';
import type { Bilan } from '../../domaine/vote';
import {
  libelleJour,
  libelleSuiteRevelation,
  ouEnEstLaPartie,
  texteRevelation,
  titreRevelation,
} from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

/** Le camp du joueur désigné, devant toute la table : sa carte se retourne, la même pour les deux camps. */
@Component({
  selector: 'app-revelation',
  imports: [CarteComponent],
  templateUrl: './revelation.component.html',
  styleUrl: './revelation.component.scss',
  host: { class: 'ecran' },
})
export class RevelationComponent {
  readonly numero = input.required<number>();
  readonly joueur = input.required<JoueurAffiche>();
  readonly camp = input.required<Camp>();
  readonly bilan = input.required<Bilan>();
  readonly termine = input.required<boolean>();
  readonly format = input.required<Format>();

  readonly suite = output<void>();

  protected readonly jour = computed(() => libelleJour(this.numero()));
  protected readonly titre = computed(() => titreRevelation(this.joueur().prenom, this.camp()));
  protected readonly texte = computed(() =>
    texteRevelation(this.joueur().prenom, this.camp(), this.bilan(), this.format()),
  );
  protected readonly enjeu = computed(() => ouEnEstLaPartie(this.bilan(), this.format(), 'vote'));
  protected readonly libelleSuite = computed(() =>
    libelleSuiteRevelation(this.numero(), this.termine()),
  );
  protected readonly motDuCamp = computed(() =>
    this.camp() === 'honnete' ? 'Honnête' : 'Faussaire',
  );
  protected readonly lettres = computed(() => longueurDuPlusLongSegment(this.motDuCamp()));
  protected readonly ouverte = signal(false);

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => {
      // Mesurer fige l'état fermé à l'écran : l'ouverture qui suit est donc animée, une seule fois.
      hote.nativeElement.getBoundingClientRect();
      this.ouverte.set(true);
    });
  }
}
