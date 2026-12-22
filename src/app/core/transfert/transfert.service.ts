import { inject, Injectable } from '@angular/core';
import { JoueursService } from '../joueurs/joueurs.service';
import { PartageService } from '../partage/partage.service';
import type { IssueDuPartage } from '../partage/partage';
import { ConfortLectureService } from '../preferences/confort-lecture.service';
import { lireChoixFortContraste } from '../preferences/confort-lecture';
import { PreferencesService } from '../preferences/preferences.service';
import { StockageService } from '../stockage/stockage.service';
import { MOTS_A_EMPORTER } from './mots-a-emporter.token';
import {
  decoderReglages,
  encoderReglages,
  type Decodage,
  type FusionDesMots,
  type Reglages,
} from './transfert';

export interface Envoi {
  readonly texte: string;
  readonly issue: IssueDuPartage;
}

/**
 * Emporte joueurs, mots de la famille et préférences d'un téléphone à l'autre, par un texte
 * partagé ou copié : rien ne passe par un serveur. Les scores et les parties restent sur place.
 */
@Injectable({ providedIn: 'root' })
export class TransfertService {
  private readonly stockage = inject(StockageService);
  private readonly joueurs = inject(JoueursService);
  private readonly motsFamille = inject(MOTS_A_EMPORTER);
  private readonly preferences = inject(PreferencesService);
  private readonly confort = inject(ConfortLectureService);
  private readonly partage = inject(PartageService);

  reglagesDuTelephone(): Reglages {
    return {
      joueurs: this.joueurs.prenoms(),
      enPause: this.joueurs.enPause(),
      motsFamille: this.motsFamille.paires(),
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

  /** Lit un texte collé ; les mots de la famille sont relus par le jeu qui les gère. */
  decoder(texte: string): Decodage {
    return decoderReglages(texte, (valeur) => this.motsFamille.lire(valeur));
  }

  /** Applique des réglages déjà validés en entier par `decoder`. */
  reprendre(reglages: Reglages): FusionDesMots {
    this.joueurs.remplacer(reglages.joueurs, reglages.enPause);
    const fusion = this.motsFamille.fusionner(reglages.motsFamille);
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
    return fusion;
  }
}
