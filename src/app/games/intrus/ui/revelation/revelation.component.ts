import { Component, computed, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { JoueurRevele } from '../../session/lecture';
import { libelleRole, libelleSuite, texteRevelation, titreRevelation } from '../libelles';
import type { AvecTeinte } from '../vue-partie';

@Component({
  selector: 'app-revelation',
  imports: [PapilloteComponent],
  templateUrl: './revelation.component.html',
  styleUrl: './revelation.component.scss',
  host: { class: 'ecran' },
})
export class RevelationComponent {
  readonly joueur = input.required<AvecTeinte<JoueurRevele>>();

  readonly continuer = output<void>();

  protected readonly titre = computed(() =>
    titreRevelation(this.joueur().prenom, this.joueur().role),
  );
  protected readonly texte = computed(() =>
    texteRevelation(this.joueur().prenom, this.joueur().role, this.joueur().suite),
  );
  protected readonly role = computed(() => libelleRole(this.joueur().role));
  protected readonly libelleSuite = computed(() => libelleSuite(this.joueur().suite));
}
