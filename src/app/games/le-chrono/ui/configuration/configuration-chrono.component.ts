import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import {
  JOUEURS_MINIMUM,
  MANCHES_POSSIBLES,
  SERIES_DE_CIBLES,
  validerConfiguration,
} from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type {
  CodeErreur,
  Configuration,
  NombreDeManches,
  SerieDeCibles,
} from '../../domaine/types';
import { lireReglages } from '../../session/reglages';
import {
  aideCibles,
  descriptionSansDepasser,
  descriptionSansRepere,
  descriptionSons,
  descriptionVibrations,
  exempleDeManche,
  libelleSerieDeCibles,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
} from '../libelles';
import { SessionChronoStore } from '../session-chrono.store';

@Component({
  selector: 'app-configuration-chrono',
  imports: [RouterLink, TableeComponent],
  templateUrl: './configuration-chrono.component.html',
  styleUrl: './configuration-chrono.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationChronoComponent {
  protected readonly store = inject(SessionChronoStore);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);

  private readonly joueurs = inject(JoueursService);
  /** Toute la tablée, pour l'affichage. Seuls les joueurs présents jouent. */
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  protected readonly couleurs = this.joueurs.couleurs;
  private readonly presents = this.joueurs.presents;

  protected readonly regles = reglesDuJeu();
  protected readonly exemple = exempleDeManche();
  protected readonly choixManches = MANCHES_POSSIBLES;
  private readonly reglages = lireReglages(inject(StockageService));
  protected readonly manches = signal<NombreDeManches>(this.reglages.manches);
  protected readonly choixCibles = SERIES_DE_CIBLES.map((serie) => ({
    serie,
    libelle: libelleSerieDeCibles(serie),
  }));
  protected readonly cibles = signal<SerieDeCibles>(this.reglages.cibles);
  protected readonly aideCibles = computed(() => aideCibles(this.cibles()));
  protected readonly sansDepasser = signal(this.reglages.sansDepasser);
  protected readonly descriptionSansDepasser = descriptionSansDepasser();
  protected readonly sansRepere = signal(this.reglages.sansRepere);
  protected readonly descriptionSansRepere = descriptionSansRepere();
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
    manches: this.manches(),
    cibles: this.cibles(),
    sansDepasser: this.sansDepasser(),
    sansRepere: this.sansRepere(),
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
    void this.router.navigate(['/le-chrono/partie']);
  }
}
