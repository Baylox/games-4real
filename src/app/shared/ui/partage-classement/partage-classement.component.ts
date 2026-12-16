import { Component, inject, input, signal } from '@angular/core';
import { PartageService } from '../../../core/partage/partage.service';
import type { LigneClassement } from '../../../core/scores/scores';
import { texteDuClassement } from '../classement/texte-classement';

/** Bouton « Partager le classement » : feuille de partage de l'appareil ou, à défaut, copie. */
@Component({
  selector: 'app-partage-classement',
  templateUrl: './partage-classement.component.html',
  styleUrl: './partage-classement.component.scss',
})
export class PartageClassementComponent {
  private readonly partage = inject(PartageService);

  readonly lignes = input.required<readonly LigneClassement[]>();

  protected readonly classementCopie = signal(false);

  protected async partager(): Promise<void> {
    this.classementCopie.set(false);
    const issue = await this.partage.partager(texteDuClassement(this.lignes()));
    this.classementCopie.set(issue === 'copie');
  }
}
