import { Component, computed, input, output, signal } from '@angular/core';
import { dePrenom } from '../../../../shared/ui/format';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/papillote/mesure';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { reponseJuste } from '../../domaine/devinette';
import type { DevinetteEnCours } from '../../session/lecture';
import { enjeuDevinette } from '../libelles';
import type { AvecTeinte } from '../vue-partie';

interface Verdict {
  readonly reponse: string;
  readonly juste: boolean;
}

@Component({
  selector: 'app-devinette',
  imports: [PapilloteComponent],
  templateUrl: './devinette.component.html',
  styleUrl: './devinette.component.scss',
  host: { class: 'ecran' },
})
export class DevinetteComponent {
  readonly devinette = input.required<AvecTeinte<DevinetteEnCours>>();

  /** Vrai si le mot des civils a été écrit correctement. */
  readonly resultat = output<boolean>();

  protected readonly dePrenom = dePrenom;
  protected readonly reponse = signal('');
  protected readonly verdict = signal<Verdict | null>(null);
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
    const reponse = this.reponse().trim();
    this.verdict.set({ reponse, juste: reponseJuste(reponse, this.devinette().motCivil) });
  }
}
