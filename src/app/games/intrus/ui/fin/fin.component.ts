import { Component, computed, input, output } from '@angular/core';
import { longueurDuPlusLongSegment } from '../../../../shared/ui/carte/mesure';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { annoncesDeFin, libelleRole, titreVictoire } from '../libelles';
import type { ResultatAffiche } from '../vue-partie';

@Component({
  selector: 'app-fin',
  imports: [CarteComponent],
  templateUrl: './fin.component.html',
  styleUrl: './fin.component.scss',
  host: { class: 'ecran' },
})
export class FinComponent {
  readonly resultat = input.required<ResultatAffiche>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() => titreVictoire(this.resultat()));
  protected readonly annonces = computed(() => annoncesDeFin(this.resultat()));
  protected readonly lettres = computed(() =>
    Math.max(
      longueurDuPlusLongSegment(this.resultat().motCivil),
      longueurDuPlusLongSegment(this.resultat().motIntrus),
    ),
  );

  protected readonly libelleRole = libelleRole;
}
