import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { ContratComponent } from '../contrat/contrat.component';
import { JoueursFilousComponent } from '../joueurs/joueurs.component';
import {
  contratEnBref,
  libelleManchesReussies,
  libelleVerdict,
  nomDuContrat,
  texteDuVerdict,
  titreFin,
} from '../libelles';
import type {
  JoueurAffiche,
  JoueurAvecManches,
  LigneDeManche,
  MancheRacontee,
} from '../vue-partie';

/** Qui gagne, puis toute la partie : le contrat de chacun, son sort, et ses accusations. */
@Component({
  selector: 'app-fin-filous',
  imports: [CarteComponent, ContratComponent, JoueursFilousComponent],
  templateUrl: './fin-filous.component.html',
  styleUrl: './fin-filous.component.scss',
  host: { class: 'ecran' },
})
export class FinFilousComponent {
  readonly gagnants = input.required<readonly JoueurAffiche[]>();
  readonly joueurs = input.required<readonly JoueurAvecManches[]>();
  readonly manches = input.required<readonly MancheRacontee[]>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly titre = computed(() =>
    titreFin(this.gagnants().map((gagnant) => gagnant.prenom)),
  );
  protected readonly reussies = computed(() =>
    this.joueurs().map((joueur) => libelleManchesReussies(joueur.reussies)),
  );

  protected readonly contratEnBref = contratEnBref;

  protected verdict({ verdict, devins }: LigneDeManche): string {
    return `${libelleVerdict(verdict)}. ${texteDuVerdict(verdict, devins)}`;
  }

  protected accusation({ accusation }: LigneDeManche): string {
    const { cible, contrat, juste } = accusation;
    return `A accusé ${cible}\u00a0: ${nomDuContrat(contrat)}. C’était ${juste ? 'juste' : 'faux'}.`;
  }
}
