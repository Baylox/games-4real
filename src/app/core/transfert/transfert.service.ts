import { inject, Injectable } from '@angular/core';
import { JoueursService } from '../joueurs/joueurs.service';
import { PartageService } from '../partage/partage.service';
import type { IssueDuPartage } from '../partage/partage';
import { ConfortLectureService } from '../preferences/confort-lecture.service';
import { lireChoixFortContraste } from '../preferences/confort-lecture';
import { PreferencesService } from '../preferences/preferences.service';
import { StockageService } from '../stockage/stockage.service';
import { ALIBIS_A_EMPORTER } from './alibis-a-emporter.token';
import { MOTS_A_EMPORTER } from './mots-a-emporter.token';
import { THEMES_A_EMPORTER } from './themes-a-emporter.token';
import {
  decoderReglages,
  encoderReglages,
  type BilanDeReprise,
  type Decodage,
  type Reglages,
} from './transfert';

export interface Envoi {
  readonly texte: string;
  readonly issue: IssueDuPartage;
}

/**
 * Emporte joueurs, mots, thèmes et alibis de la famille et préférences d'un téléphone à l'autre,
 * par un texte partagé ou copié : rien ne passe par un serveur. Les scores et les parties restent sur place.
 */
@Injectable({ providedIn: 'root' })
export class TransfertService {
  private readonly stockage = inject(StockageService);
  private readonly joueurs = inject(JoueursService);
  private readonly motsFamille = inject(MOTS_A_EMPORTER);
  private readonly themesFamille = inject(THEMES_A_EMPORTER);
  private readonly alibisFamille = inject(ALIBIS_A_EMPORTER);
  private readonly preferences = inject(PreferencesService);
  private readonly confort = inject(ConfortLectureService);
  private readonly partage = inject(PartageService);

  reglagesDuTelephone(): Reglages {
    return {
      joueurs: this.joueurs.prenoms(),
      enPause: this.joueurs.enPause(),
      motsFamille: this.motsFamille.paires(),
      themesFamille: this.themesFamille.themes(),
      alibisFamille: this.alibisFamille.alibis(),
      preferences: {
        affichageMot: this.preferences.modeAffichageMot(),
        sons: this.preferences.sons(),
        vibrations: this.preferences.vibrations(),
        grandTexte: this.confort.grandTexte(),
        // Le choix du joueur, pas ce que le système impose à ce téléphone-ci.
        fortContraste: lireChoixFortContraste(this.stockage),
        lectureFacile: this.confort.lectureFacile(),
      },
    };
  }

  /** Feuille de partage du téléphone s'il en a une, presse-papiers sinon. */
  async envoyer(): Promise<Envoi> {
    const texte = encoderReglages(this.reglagesDuTelephone());
    return { texte, issue: await this.partage.partager(texte) };
  }

  /** Lit un texte collé ; les contenus de la famille sont relus par le jeu qui les gère. */
  decoder(texte: string): Decodage {
    return decoderReglages(texte, {
      mots: (valeur) => this.motsFamille.lire(valeur),
      themes: (valeur) => this.themesFamille.lire(valeur),
      alibis: (valeur) => this.alibisFamille.lire(valeur),
    });
  }

  /**
   * Applique des réglages déjà validés en entier par `decoder`. Un texte d'avant les thèmes ou les
   * alibis laisse ceux du téléphone tels quels.
   */
  reprendre(reglages: Reglages): BilanDeReprise {
    this.joueurs.remplacer(reglages.joueurs, reglages.enPause);
    const mots = this.motsFamille.fusionner(reglages.motsFamille);
    const themes =
      reglages.themesFamille === undefined
        ? null
        : this.themesFamille.fusionner(reglages.themesFamille);
    const alibis =
      reglages.alibisFamille === undefined
        ? null
        : this.alibisFamille.fusionner(reglages.alibisFamille);
    const { affichageMot, sons, vibrations, grandTexte, fortContraste, lectureFacile } =
      reglages.preferences;
    this.preferences.choisirModeAffichageMot(affichageMot);
    this.preferences.choisirSons(sons);
    this.preferences.choisirVibrations(vibrations);
    this.confort.reglerGrandTexte(grandTexte);
    if (fortContraste !== null) {
      this.confort.reglerFortContraste(fortContraste);
    }
    if (lectureFacile !== undefined) {
      this.confort.reglerLectureFacile(lectureFacile);
    }
    return { mots, themes, alibis };
  }
}
