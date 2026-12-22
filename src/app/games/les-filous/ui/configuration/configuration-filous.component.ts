import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { ReglesComponent } from '../../../../shared/ui/regles/regles.component';
import { TableeComponent } from '../../../../shared/ui/tablee/tablee.component';
import {
  OBJECTIFS_POSSIBLES,
  JOUEURS_MINIMUM,
  validerConfiguration,
} from '../../domaine/configuration';
import { ErreurJeu } from '../../domaine/erreurs';
import type { CodeErreur, Configuration, Objectif } from '../../domaine/types';
import { lireReglages } from '../../session/reglages';
import {
  exempleDeManche,
  messageConfiguration,
  messageJoueursManquants,
  reglesDuJeu,
} from '../libelles';
import { ListeDesContratsComponent } from '../liste-des-contrats/liste-des-contrats.component';
import { SessionFilousStore } from '../session-filous.store';

@Component({
  selector: 'app-configuration-filous',
  imports: [ListeDesContratsComponent, ReglesComponent, RouterLink, TableeComponent],
  templateUrl: './configuration-filous.component.html',
  styleUrl: './configuration-filous.component.scss',
  host: { class: 'ecran' },
})
export class ConfigurationFilousComponent {
  protected readonly store = inject(SessionFilousStore);
  private readonly router = inject(Router);

  private readonly joueurs = inject(JoueursService);
  /** Toute la tablée, pour l'affichage. Seuls les joueurs présents jouent. */
  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly enPause = this.joueurs.enPause;
  protected readonly couleurs = this.joueurs.couleurs;
  private readonly presents = this.joueurs.presents;

  protected readonly regles = reglesDuJeu();
  protected readonly exemple = exempleDeManche();
  protected readonly choixObjectif = OBJECTIFS_POSSIBLES;
  protected readonly objectif = signal<Objectif>(lireReglages(inject(StockageService)).objectif);
  protected readonly messageJoueursManquants = messageJoueursManquants();

  protected readonly assezDeJoueurs = computed(() => this.presents().length >= JOUEURS_MINIMUM);

  private readonly configuration = computed<Configuration>(() => ({
    prenoms: this.presents(),
    objectif: this.objectif(),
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
    void this.router.navigate(['/les-filous/partie']);
  }
}
