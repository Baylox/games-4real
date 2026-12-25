import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { OptionParisComponent } from '../../../../shared/paris/option-paris.component';
import { DemoEchecsComponent } from '../../../../shared/ui/demo-echecs/demo-echecs.component';
import { ReglesComponent } from '../../../../shared/ui/regles/regles.component';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { MODES_AFFICHAGE_MOT } from '../../../../core/preferences/affichage-mot';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { SonService } from '../../../../core/son/son.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import {
  AJOUTS_POSSIBLES,
  MINUTES_PAR_DEFAUT,
  MINUTES_POSSIBLES,
} from '../../../la-pendule/domaine/configuration';
import { libelleAjout } from '../../../la-pendule/ui/libelles';
import { JOUEURS_MINIMUM, validerConfiguration } from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { Ajout, Configuration, Minutes } from '../../domaine/types';
import { configurationRetenue, lireReglages } from '../../session/reglages';
import { demoDuJeu } from '../demo';
import {
  aideModeToucher,
  descriptionSons,
  descriptionToucheEnSilence,
  descriptionVibrations,
  exempleDePartie,
  libelleModeAffichage,
  libelleTemps,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
  resumeModeAffichage,
  resumeVariantes,
  type CodeErreurConfiguration,
} from '../libelles';
import { SessionPaireStore } from '../session-paire.store';

@Component({
  selector: 'app-configuration-paire',
  imports: [DemoEchecsComponent, RouterLink, OptionParisComponent, ReglesComponent],
  templateUrl: './configuration-paire.component.html',
  styleUrl: './configuration-paire.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationPaireComponent {
  protected readonly store = inject(SessionPaireStore);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);

  private readonly joueurs = inject(JoueursService);
  /** Seuls les joueurs présents peuvent jouer. */
  protected readonly presents = this.joueurs.presents;
  protected readonly enPause = this.joueurs.enPause;

  protected readonly regles = reglesDuJeu();
  protected readonly exemple = exempleDePartie();
  protected readonly demo = demoDuJeu();
  protected readonly choixMinutes = MINUTES_POSSIBLES;
  protected readonly choixAjouts = AJOUTS_POSSIBLES;
  protected readonly choixTemps = [false, true] as const;
  protected readonly libelleAjout = libelleAjout;
  protected readonly libelleTemps = libelleTemps;

  private readonly retenue = this.configurationDeDepart();
  protected readonly blancs = signal<string>(this.retenue.prenoms[0] ?? '');
  protected readonly noirs = signal<string>(this.retenue.prenoms[1] ?? '');
  protected readonly avecPendule = signal<boolean>(this.retenue.avecPendule);
  protected readonly minutesBlancs = signal<Minutes>(this.retenue.minutes[0] ?? MINUTES_PAR_DEFAUT);
  protected readonly minutesNoirs = signal<Minutes>(this.retenue.minutes[1] ?? MINUTES_PAR_DEFAUT);
  protected readonly ajout = signal<Ajout>(this.retenue.ajout);
  protected readonly toucheEnSilence = signal<boolean>(this.retenue.toucheEnSilence === true);
  protected readonly descriptionToucheEnSilence = descriptionToucheEnSilence();
  protected readonly resumeVariantes = computed(() => resumeVariantes(this.toucheEnSilence()));

  protected readonly modesAffichage = MODES_AFFICHAGE_MOT;
  protected readonly modeAffichageMot = this.preferences.modeAffichageMot;
  protected readonly libelleModeAffichage = libelleModeAffichage;
  protected readonly aideModeToucher = aideModeToucher();
  protected readonly resumeAffichage = computed(() => resumeModeAffichage(this.modeAffichageMot()));

  protected readonly sonsProposes = inject(SonService).disponible;
  protected readonly sons = this.preferences.sons;
  protected readonly descriptionSons = descriptionSons();
  protected readonly vibrationsProposees = inject(VibrationService).disponible;
  protected readonly vibrations = this.preferences.vibrations;
  protected readonly descriptionVibrations = descriptionVibrations();
  protected readonly messageJoueursManquants = messageJoueursManquants();

  protected readonly assezDeJoueurs = computed(() => this.presents().length >= JOUEURS_MINIMUM);

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: [this.blancs(), this.noirs()],
    avecPendule: this.avecPendule(),
    minutes: [this.minutesBlancs(), this.minutesNoirs()],
    ajout: this.ajout(),
    toucheEnSilence: this.toucheEnSilence(),
  }));
  private readonly erreur = computed<CodeErreurConfiguration | null>(() => {
    try {
      validerConfiguration(this.configuration());
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurJeu) {
        return erreur.code as CodeErreurConfiguration;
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

  /** Les couleurs changent de main : chacun garde son temps. */
  protected inverserLesCouleurs(): void {
    const [blancs, noirs] = [this.blancs(), this.noirs()];
    const [minutesBlancs, minutesNoirs] = [this.minutesBlancs(), this.minutesNoirs()];
    this.blancs.set(noirs);
    this.noirs.set(blancs);
    this.minutesBlancs.set(minutesNoirs);
    this.minutesNoirs.set(minutesBlancs);
  }

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/echec-et-paire/partie']);
  }

  /** Les réglages retenus, ou à défaut ceux d'un appareil neuf, avec les joueurs présents. */
  private configurationDeDepart(): Configuration {
    const stockage = inject(StockageService);
    const presents = this.joueurs.presents();
    const reglages = lireReglages(stockage);
    return (
      configurationRetenue(stockage, presents) ?? { ...reglages, prenoms: presents.slice(0, 2) }
    );
  }
}
