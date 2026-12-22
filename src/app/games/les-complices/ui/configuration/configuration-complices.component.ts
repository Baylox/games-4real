import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ReglesComponent } from '../../../../shared/ui/regles/regles.component';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import { JOUEURS_MINIMUM, validerConfiguration } from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { CodeErreur, Configuration } from '../../domaine/types';
import {
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
} from '../libelles';
import { SessionComplicesStore } from '../session-complices.store';

@Component({
  selector: 'app-configuration-complices',
  imports: [ReglesComponent, RouterLink, TableeComponent],
  templateUrl: './configuration-complices.component.html',
  styleUrl: './configuration-complices.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationComplicesComponent {
  protected readonly store = inject(SessionComplicesStore);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);

  private readonly joueurs = inject(JoueursService);
  /** Toute la tablée, pour l'affichage. Seuls les joueurs présents jouent. */
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  protected readonly couleurs = this.joueurs.couleurs;
  private readonly presents = this.joueurs.presents;

  protected readonly regles = reglesDuJeu();
  protected readonly exemple = exempleDePartie();
  protected readonly sonsProposes = inject(SonService).disponible;
  protected readonly sons = this.preferences.sons;
  protected readonly descriptionSons = descriptionSons();
  protected readonly vibrationsProposees = inject(VibrationService).disponible;
  protected readonly vibrations = this.preferences.vibrations;
  protected readonly descriptionVibrations = descriptionVibrations();
  protected readonly messageJoueursManquants = messageJoueursManquants();

  protected readonly assezDeJoueurs = computed(() => this.presents().length >= JOUEURS_MINIMUM);

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: this.presents(),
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

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/les-complices/partie']);
  }
}
