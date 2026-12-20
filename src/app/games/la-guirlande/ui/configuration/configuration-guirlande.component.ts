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
  TOURS_POSSIBLES,
  validerConfiguration,
} from '../../domaine/configuration';
import { PAPILLOTES } from '../../domaine/couleurs';
import { ErreurJeu } from '../../domaine/erreurs';
import type { CodeErreur, Configuration, NombreDeTours } from '../../domaine/types';
import { lireReglages } from '../../session/reglages';
import {
  descriptionARebours,
  descriptionDeuxPapillotes,
  descriptionSons,
  descriptionTours,
  descriptionVibrations,
  exempleDeManche,
  libelleTours,
  messageConfiguration,
  messageJoueursManquants,
  OPTION_A_REBOURS,
  OPTION_DEUX_PAPILLOTES,
  reglesDuJeu,
} from '../libelles';
import { SessionGuirlandeStore } from '../session-guirlande.store';
import { SymboleComponent } from '../symbole/symbole.component';

@Component({
  selector: 'app-configuration-guirlande',
  imports: [RouterLink, SymboleComponent, TableeComponent],
  templateUrl: './configuration-guirlande.component.html',
  styleUrl: './configuration-guirlande.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationGuirlandeComponent {
  protected readonly store = inject(SessionGuirlandeStore);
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
  protected readonly papillotes = PAPILLOTES;
  protected readonly choixTours = TOURS_POSSIBLES;
  protected readonly libelleTours = libelleTours;
  private readonly reglages = lireReglages(inject(StockageService));
  protected readonly tours = signal<NombreDeTours>(this.reglages.tours);
  /** Combien de manches font les tours choisis, avec les joueurs présents. */
  protected readonly descriptionTours = computed(() =>
    descriptionTours(this.tours(), this.presents().length),
  );
  protected readonly deuxPapillotes = signal(this.reglages.deuxPapillotes);
  protected readonly optionDeuxPapillotes = OPTION_DEUX_PAPILLOTES;
  protected readonly descriptionDeuxPapillotes = descriptionDeuxPapillotes();
  protected readonly aRebours = signal(this.reglages.aRebours);
  protected readonly optionARebours = OPTION_A_REBOURS;
  protected readonly descriptionARebours = descriptionARebours();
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
    tours: this.tours(),
    deuxPapillotes: this.deuxPapillotes(),
    aRebours: this.aRebours(),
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
    void this.router.navigate(['/la-guirlande/partie']);
  }
}
