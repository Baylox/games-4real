import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HistoriqueService } from '../core/historique/historique.service';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { ScoresService } from '../core/scores/scores.service';
import { ClassementComponent } from '../shared/ui/classement/classement.component';
import { ConfirmationComponent } from '../shared/ui/confirmation/confirmation.component';
import { formaterPoints } from '../shared/ui/format';
import { PapilloteComponent } from '../shared/ui/papillote/papillote.component';
import { PartageClassementComponent } from '../shared/ui/partage-classement/partage-classement.component';
import { teinteDuPrenom } from '../shared/ui/teintes';
import { TitresSoireeComponent } from '../shared/ui/titres-soiree/titres-soiree.component';
import { empanDuPrenom } from './empan';
import { libelleDeLaMarche, repartirSurLePodium } from './marches';

@Component({
  selector: 'app-podium',
  imports: [
    ClassementComponent,
    ConfirmationComponent,
    PapilloteComponent,
    PartageClassementComponent,
    RouterLink,
    TitresSoireeComponent,
  ],
  templateUrl: './podium.component.html',
  styleUrl: './podium.component.scss',
  host: { class: 'ecran' },
})
export class PodiumComponent {
  private readonly historique = inject(HistoriqueService);
  private readonly joueurs = inject(JoueursService);
  private readonly routeur = inject(Router);
  private readonly scores = inject(ScoresService);

  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.prenoms(), ligne.prenom),
      empan: empanDuPrenom(ligne.prenom),
    })),
  );
  private readonly podium = computed(() => repartirSurLePodium(this.classement()));
  protected readonly marches = computed(() =>
    this.podium().marches.map((marche) => ({
      ...marche,
      libelle: libelleDeLaMarche(marche.rang, marche.joueurs.length, marche.points),
      points: formaterPoints(marche.points),
    })),
  );
  protected readonly suite = computed(() => this.podium().suite);
  protected readonly titres = this.historique.titres;
  protected readonly nouvelleSoireeDemandee = signal(false);

  protected async commencerUneNouvelleSoiree(): Promise<void> {
    this.nouvelleSoireeDemandee.set(false);
    this.scores.remettreAZero();
    this.historique.effacer();
    await this.routeur.navigate(['/']);
  }
}
