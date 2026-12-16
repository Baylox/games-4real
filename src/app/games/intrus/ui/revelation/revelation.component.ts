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
import { longueurDuPlusLongSegment } from '../../../../shared/ui/papillote/mesure';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { JoueurRevele } from '../../session/lecture';
import { libelleRoleRevele, libelleSuite, texteRevelation, titreRevelation } from '../libelles';
import type { AvecTeinte } from '../vue-partie';

@Component({
  selector: 'app-revelation',
  imports: [PapilloteComponent],
  templateUrl: './revelation.component.html',
  host: { class: 'ecran' },
})
export class RevelationComponent {
  readonly joueur = input.required<AvecTeinte<JoueurRevele>>();

  /** Émis une seule fois, quand la papillote s'ouvre sur le rôle. */
  readonly revele = output<void>();
  readonly continuer = output<void>();

  /** Prénom de l'inséparable qui sort avec le joueur éliminé, `null` s'il n'en avait pas. */
  private readonly inseparable = computed(() => this.joueur().inseparable?.prenom ?? null);
  protected readonly titre = computed(() =>
    titreRevelation(this.joueur().prenom, this.joueur().role, this.inseparable()),
  );
  protected readonly texte = computed(() =>
    texteRevelation(
      this.joueur().prenom,
      this.joueur().role,
      this.joueur().suite,
      this.inseparable(),
    ),
  );
  protected readonly role = computed(() =>
    libelleRoleRevele(this.joueur().role, this.inseparable() !== null),
  );
  protected readonly lettres = computed(() => longueurDuPlusLongSegment(this.role()));
  protected readonly libelleSuite = computed(() => libelleSuite(this.joueur().suite));
  protected readonly ouverte = signal(false);

  constructor() {
    const hote = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => {
      // Mesurer fige l'état fermé à l'écran : l'ouverture qui suit est donc animée, une seule fois.
      hote.nativeElement.getBoundingClientRect();
      this.ouverte.set(true);
      this.revele.emit();
    });
  }
}
