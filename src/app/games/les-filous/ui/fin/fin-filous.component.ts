import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { SacreComponent } from '../../../../shared/ui/sacre/sacre.component';
import { formaterPoints } from '../../../../shared/ui/format';
import { ContratComponent } from '../contrat/contrat.component';
import { JoueursFilousComponent } from '../joueurs/joueurs.component';
import {
  contratEnBref,
  libelleVerdict,
  nomDuContrat,
  texteDeLAnnonce,
  texteDuVerdict,
} from '../libelles';
import type { JoueurAffiche, JoueurAvecPoints, LigneDeManche, MancheRacontee } from '../vue-partie';

/** Qui gagne, puis toute la partie : le contrat de chacun, son sort, et ses accusations. */
@Component({
  selector: 'app-fin-filous',
  imports: [CarteComponent, ContratComponent, JoueursFilousComponent, SacreComponent],
  templateUrl: './fin-filous.component.html',
  styleUrl: './fin-filous.component.scss',
  host: { class: 'ecran' },
})
export class FinFilousComponent {
  readonly gagnant = input.required<JoueurAffiche>();
  readonly joueurs = input.required<readonly JoueurAvecPoints[]>();
  readonly manches = input.required<readonly MancheRacontee[]>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly points = computed(() =>
    this.joueurs().map((joueur) => formaterPoints(joueur.points)),
  );

  protected readonly contratEnBref = contratEnBref;
  protected readonly texteDeLAnnonce = texteDeLAnnonce;
  protected readonly formaterPoints = formaterPoints;

  protected verdict({ verdict, devins }: LigneDeManche): string {
    return `${libelleVerdict(verdict)}. ${texteDuVerdict(verdict, devins)}`;
  }

  protected accusation({ accusation }: LigneDeManche): string {
    const { cible, contrat, juste } = accusation;
    return `A accusé ${cible}\u00a0: ${nomDuContrat(contrat)}. C’était ${juste ? 'juste' : 'faux'}.`;
  }
}
