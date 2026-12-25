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
import {
  AJOUTS_POSSIBLES,
  inverserLesCouleurs,
  JOUEURS_MINIMUM,
  MINUTES_PAR_DEFAUT,
  MINUTES_POSSIBLES,
  validerConfiguration,
} from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { Ajout, CodeErreur, Configuration, Minutes } from '../../domaine/types';
import { configurationRetenue, lireReglages } from '../../session/reglages';
import { demoDuJeu } from '../demo';
import {
  descriptionArmageddon,
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  libelleAjout,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
} from '../libelles';
import { SessionPenduleStore } from '../session-pendule.store';

@Component({
  selector: 'app-configuration-pendule',
  imports: [RouterLink, DemoEchecsComponent, OptionParisComponent, ReglesComponent],
  templateUrl: './configuration-pendule.component.html',
  styleUrl: './configuration-pendule.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationPenduleComponent {
  protected readonly store = inject(SessionPenduleStore);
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
  protected readonly libelleAjout = libelleAjout;

  private readonly retenue = this.configurationDeDepart();
  protected readonly blancs = signal<string>(this.retenue.prenoms[0] ?? '');
  protected readonly noirs = signal<string>(this.retenue.prenoms[1] ?? '');
  protected readonly minutesBlancs = signal<Minutes>(this.retenue.minutes[0] ?? MINUTES_PAR_DEFAUT);
  protected readonly minutesNoirs = signal<Minutes>(this.retenue.minutes[1] ?? MINUTES_PAR_DEFAUT);
  protected readonly ajout = signal<Ajout>(this.retenue.ajout);
  protected readonly armageddon = signal<boolean>(this.retenue.armageddon === true);
  protected readonly descriptionArmageddon = descriptionArmageddon();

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
    minutes: [this.minutesBlancs(), this.minutesNoirs()],
    ajout: this.ajout(),
    armageddon: this.armageddon(),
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

  /** Les couleurs changent de main ; avec Armageddon, les temps restent aux couleurs. */
  protected inverserLesCouleurs(): void {
    const { prenoms, minutes } = inverserLesCouleurs(this.configuration());
    this.blancs.set(prenoms[0] ?? '');
    this.noirs.set(prenoms[1] ?? '');
    this.minutesBlancs.set(minutes[0] ?? MINUTES_PAR_DEFAUT);
    this.minutesNoirs.set(minutes[1] ?? MINUTES_PAR_DEFAUT);
  }

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/la-pendule/partie']);
  }

  /** Les réglages retenus, ou à défaut ceux d'un appareil neuf, avec les joueurs présents. */
  private configurationDeDepart(): Configuration {
    const stockage = inject(StockageService);
    const presents = this.joueurs.presents();
    const reglages = lireReglages(stockage);
    return (
      configurationRetenue(stockage, presents) ?? {
        prenoms: presents.slice(0, 2),
        minutes: reglages.minutes,
        ajout: reglages.ajout,
        armageddon: reglages.armageddon,
      }
    );
  }
}
