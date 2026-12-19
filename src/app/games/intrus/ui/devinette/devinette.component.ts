import { Component, computed, input, output, signal } from '@angular/core';
import { dePrenom } from '../../../../shared/ui/format';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/papillote/mesure';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { DevinetteEnCours } from '../../session/lecture';
import { enjeuDevinette } from '../libelles';
import type { AvecTeinte } from '../vue-partie';

@Component({
  selector: 'app-devinette',
  imports: [PapilloteComponent],
  templateUrl: './devinette.component.html',
  styleUrl: './devinette.component.scss',
  host: { class: 'ecran' },
})
export class DevinetteComponent {
  readonly devinette = input.required<AvecTeinte<DevinetteEnCours>>();

  /** Le mot écrit, à retenir dans la session : le verdict revient ensuite par `devinette`. */
  readonly proposition = output<string>();
  readonly continuer = output<void>();

  protected readonly dePrenom = dePrenom;
  protected readonly reponse = signal('');
  protected readonly verdict = computed(() => this.devinette().verdict);
  protected readonly reponseVide = computed(() => this.reponse().trim() === '');
  protected readonly enjeu = computed(() =>
    enjeuDevinette(this.devinette().prenom, this.devinette().role),
  );
  protected readonly lettres = computed(() => longueurDuPlusLongSegment(this.devinette().motCivil));

  protected saisir(evenement: Event): void {
    this.reponse.set((evenement.target as HTMLInputElement).value);
  }

  protected valider(evenement: Event): void {
    evenement.preventDefault();
    if (this.reponseVide()) {
      return;
    }
    this.proposition.emit(this.reponse().trim());
  }
}
