import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PalmaresService } from '../core/palmares/palmares.service';
import { JEUX } from '../games/registre';
import { ConfirmationComponent } from '../shared/ui/confirmation/confirmation.component';
import { formaterPoints } from '../shared/ui/format';
import { dateEnToutesLettres, libelleDesParties, libelleDesVictoires } from './libelles-palmares';

/** Le titre de chaque jeu, y compris ceux à venir ; un jeu retiré n'y figure plus. */
const TITRES_DES_JEUX: ReadonlyMap<string, string> = new Map(
  JEUX.map((jeu) => [jeu.id, jeu.titre]),
);

/** Sur le palmarès, chaque soirée ne garde que son podium : les trois premières places. */
const DERNIER_RANG_DU_PODIUM = 3;

@Component({
  selector: 'app-palmares',
  imports: [ConfirmationComponent, RouterLink],
  templateUrl: './palmares.component.html',
  styleUrl: './palmares.component.scss',
  host: { class: 'ecran' },
})
export class PalmaresComponent {
  private readonly palmares = inject(PalmaresService);
  private readonly routeur = inject(Router);

  protected readonly soirees = computed(() =>
    this.palmares.soirees().map((soiree) => ({
      date: soiree.date,
      titre: dateEnToutesLettres(soiree.date),
      parties: libelleDesParties(soiree.parties, TITRES_DES_JEUX),
      podium: soiree.classement
        .filter((ligne) => ligne.rang <= DERNIER_RANG_DU_PODIUM)
        .map((ligne) => ({ ...ligne, points: formaterPoints(ligne.points) })),
    })),
  );
  protected readonly victoires = computed(() =>
    this.palmares.victoires().map((ligne) => ({
      ...ligne,
      libelle: libelleDesVictoires(ligne.victoires),
    })),
  );
  protected readonly effacementDemande = signal(false);

  protected async effacer(): Promise<void> {
    this.effacementDemande.set(false);
    this.palmares.effacer();
    await this.routeur.navigate(['/']);
  }
}
