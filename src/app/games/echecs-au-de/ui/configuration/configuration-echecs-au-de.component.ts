import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { OptionParisComponent } from '../../../../shared/paris/option-paris.component';
import { DemoEchecsComponent } from '../../../../shared/ui/demo-echecs/demo-echecs.component';
import { ReglesComponent } from '../../../../shared/ui/regles/regles.component';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { JOUEURS_MINIMUM, validerConfiguration } from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { CodeErreur, Configuration } from '../../domaine/types';
import { configurationRetenue } from '../../session/reglages';
import { demoDuJeu } from '../demo';
import {
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
} from '../libelles';
import { SessionEchecsAuDeStore } from '../session-echecs-au-de.store';

@Component({
  selector: 'app-configuration-echecs-au-de',
  imports: [DemoEchecsComponent, RouterLink, OptionParisComponent, ReglesComponent],
  templateUrl: './configuration-echecs-au-de.component.html',
  styleUrl: './configuration-echecs-au-de.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationEchecsAuDeComponent {
  protected readonly store = inject(SessionEchecsAuDeStore);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);

  private readonly joueurs = inject(JoueursService);
  /** Seuls les joueurs présents peuvent jouer. */
  protected readonly presents = this.joueurs.presents;
  protected readonly enPause = this.joueurs.enPause;

  protected readonly regles = reglesDuJeu();
  protected readonly exemple = exempleDePartie();
  protected readonly demo = demoDuJeu();
  protected readonly messageJoueursManquants = messageJoueursManquants();

  protected readonly sonsProposes = inject(SonService).disponible;
  protected readonly sons = this.preferences.sons;
  protected readonly descriptionSons = descriptionSons();
  protected readonly vibrationsProposees = inject(VibrationService).disponible;
  protected readonly vibrations = this.preferences.vibrations;
  protected readonly descriptionVibrations = descriptionVibrations();

  private readonly retenue = this.configurationDeDepart();
  protected readonly blancs = signal<string>(this.retenue.prenoms[0] ?? '');
  protected readonly noirs = signal<string>(this.retenue.prenoms[1] ?? '');

  protected readonly assezDeJoueurs = computed(() => this.presents().length >= JOUEURS_MINIMUM);

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: [this.blancs(), this.noirs()],
  }));
  private readonly erreur = computed<CodeErreur | null>(() => {
    try {
      validerConfiguration(this.configuration());
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurJeu) {
        return erreur.code;
      }
      throw erreur;
    }
  });
  protected readonly messageErreur = computed(() => {
    const code = this.erreur();
    return code === null ? null : messageConfiguration(code);
  });

  protected estCochee(evenement: Event): boolean {
    return (evenement.target as HTMLInputElement).checked;
  }

  protected valeurChoisie(evenement: Event): string {
    return (evenement.target as HTMLSelectElement).value;
  }

  protected inverserLesCouleurs(): void {
    const [blancs, noirs] = [this.blancs(), this.noirs()];
    this.blancs.set(noirs);
    this.noirs.set(blancs);
  }

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/echecs-au-de/partie']);
  }

  /** Les joueurs retenus, ou à défaut les deux premiers présents. */
  private configurationDeDepart(): Configuration {
    const presents = this.joueurs.presents();
    return (
      configurationRetenue(inject(StockageService), presents) ?? { prenoms: presents.slice(0, 2) }
    );
  }
}
