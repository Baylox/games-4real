import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { ReglesComponent } from '../../../../shared/ui/regles/regles.component';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import { JOUEURS_MINIMUM, validerConfiguration } from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { CodeErreur, Configuration } from '../../domaine/types';
import { lireReglages } from '../../session/configuration-retenue';
import { AlibisFamilleService } from '../alibis-famille.service';
import {
  aideAlibisFamille,
  descriptionAlibisFamille,
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
  resumeAlibis,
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

  /** Les alibis écrits par la famille : l'option n'apparaît qu'à partir du premier. */
  protected readonly alibisFamille = inject(AlibisFamilleService).alibis;
  /** Le choix retenu à la partie précédente, décoché sur un appareil neuf. */
  protected readonly alibisFamilleCoches = signal(
    lireReglages(inject(StockageService)).avecAlibisFamille,
  );
  /** Sans alibi de la famille, l'option cachée ne compte pas. */
  protected readonly avecAlibisFamille = computed(
    () => this.alibisFamilleCoches() && this.alibisFamille().length > 0,
  );
  protected readonly resumeAlibis = computed(() => resumeAlibis(this.avecAlibisFamille()));
  protected readonly descriptionAlibisFamille = descriptionAlibisFamille();
  protected readonly aideAlibisFamille = aideAlibisFamille();

  protected readonly assezDeJoueurs = computed(() => this.presents().length >= JOUEURS_MINIMUM);

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: this.presents(),
    avecAlibisFamille: this.avecAlibisFamille(),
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
