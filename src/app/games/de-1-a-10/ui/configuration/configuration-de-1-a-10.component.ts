import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { MODES_AFFICHAGE_MOT } from '../../../../core/preferences/affichage-mot';
import { PreferencesService } from '../../../../core/preferences/preferences.service';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import {
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
  validerConfiguration,
} from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { CodeErreur, Configuration, NombreDeManches } from '../../domaine/types';
import {
  aideModeLecture,
  libelleModeLecture,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
  TITRE_REGLAGE_LECTURE,
} from '../libelles';
import { SessionDe1A10Store } from '../session-de-1-a-10.store';

@Component({
  selector: 'app-configuration-de-1-a-10',
  imports: [RouterLink, TableeComponent],
  templateUrl: './configuration-de-1-a-10.component.html',
  styleUrl: './configuration-de-1-a-10.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationDe1A10Component {
  protected readonly store = inject(SessionDe1A10Store);
  protected readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);
  private readonly joueurs = inject(JoueursService);

  /** Toute la tablée, pour l'affichage. Seuls les joueurs présents jouent. */
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  private readonly presents = this.joueurs.presents;

  protected readonly regles = reglesDuJeu();
  protected readonly choixManches = MANCHES_POSSIBLES;
  protected readonly manches = signal<NombreDeManches>(MANCHES_PAR_DEFAUT);

  /** Le réglage est celui de l'affichage du mot de L'intrus : un seul geste à apprendre. */
  protected readonly titreReglageLecture = TITRE_REGLAGE_LECTURE;
  protected readonly modesLecture = MODES_AFFICHAGE_MOT;
  protected readonly modeLecture = this.preferences.modeAffichageMot;
  protected readonly libelleModeLecture = libelleModeLecture;
  protected readonly aideModeLecture = aideModeLecture;

  protected readonly messageJoueursManquants = messageJoueursManquants();
  protected readonly assezDeJoueurs = computed(() => this.presents().length >= JOUEURS_MINIMUM);

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: this.presents(),
    manches: this.manches(),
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

  protected lancer(): void {
    if (this.erreur() !== null) {
      return;
    }
    this.store.demarrer(this.configuration());
    void this.router.navigate(['/de-1-a-10/partie']);
  }
}
