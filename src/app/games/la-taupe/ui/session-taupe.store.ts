import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HORLOGE } from '../../../core/horloge.token';
import { HORLOGE_MONOTONE } from '../../../core/horloge-monotone.token';
import { StockageService } from '../../../core/stockage/stockage.service';
import type { Camp, Configuration } from '../domaine/types';
import { CLE_SESSION_TAUPE } from '../session/cles';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import * as deroule from '../session/session';
import type { Declaration, Instant, Phase, SessionTaupe } from '../session/types';
import { estSessionTaupe } from '../session/validation';

/** Identifiant du jeu, celui du registre. */
const JEU_TAUPE = 'la-taupe';

const estSessionOuRien = (valeur: unknown): valeur is SessionTaupe | null =>
  valeur === null || estSessionTaupe(valeur);

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque geste. Le jeu ne rapporte pas
 * de points : rien ne va au classement ni à l'historique de la soirée. Un tour trouvé en cours à la
 * création du store (page rechargée, écran quitté puis repris) est décompté à l'heure murale, et la
 * partie revient en pause.
 */
@Injectable()
export class SessionTaupeStore {
  private readonly stockage = inject(StockageService);
  private readonly alea = inject(ALEA);
  private readonly murale = inject(HORLOGE);
  private readonly monotone = inject(HORLOGE_MONOTONE);

  private readonly etat = signal<SessionTaupe | null>(
    this.stockage.lire<SessionTaupe | null>(CLE_SESSION_TAUPE, null, estSessionOuRien),
  );

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));
  readonly phase = computed<Phase | null>(() => this.etat()?.etape.phase ?? null);

  constructor() {
    this.appliquer((session) => deroule.interrompre(session, this.murale()));
  }

  /** L'instant présent, sur les deux horloges. */
  instant(): Instant {
    return { murale: this.murale(), monotone: this.monotone() };
  }

  /** Le téléphone retient aussi les réglages de la partie, et le jeu comme dernier jeu lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, JEU_TAUPE);
    this.enregistrer(deroule.demarrerSession(configuration, this.alea, this.murale()));
  }

  voirRole(): void {
    this.appliquer(deroule.voirRole);
  }

  joueurSuivant(): void {
    this.appliquer((session) => deroule.joueurSuivant(session, this.murale()));
  }

  commencer(): void {
    this.appliquer((session) => deroule.commencer(session, this.instant()));
  }

  toucher(camp: Camp): void {
    this.appliquer((session) => deroule.toucher(session, camp, this.instant()));
  }

  /** Constate la chute du temps du camp au trait. */
  verifierLeTemps(): void {
    this.appliquer((session) => deroule.constaterChute(session, this.instant()));
  }

  /** Arrête la pendule, si elle tourne. */
  mettreEnPause(): void {
    if (this.phase() === 'tour') {
      this.appliquer((session) => deroule.mettreEnPause(session, this.instant()));
    }
  }

  /** « Un juré interroge » : pendant un tour, la pendule s'arrête pour lui. */
  interroger(): void {
    if (this.phase() === 'tour') {
      this.appliquer((session) => deroule.interroger(session, this.instant()));
    }
  }

  donnerLaParole(jure: number): void {
    this.appliquer((session) => deroule.donnerLaParole(session, jure));
  }

  reprendre(): void {
    this.appliquer((session) => deroule.reprendre(session, this.instant()));
  }

  declarer(declaration: Declaration): void {
    this.appliquer((session) => deroule.declarerFin(session, this.instant(), declaration));
  }

  reprendreLaPartie(): void {
    this.appliquer(deroule.reprendreLaPartie);
  }

  passerAuVote(): void {
    this.appliquer((session) => deroule.passerAuVote(session, this.murale()));
  }

  voter(suspect: number): void {
    this.appliquer((session) => deroule.voter(session, suspect, this.murale()));
  }

  reveler(): void {
    this.appliquer((session) => deroule.reveler(session, this.murale()));
  }

  rejouer(): void {
    this.appliquer((session) => deroule.rejouer(session, this.alea, this.murale()));
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_TAUPE);
  }

  private appliquer(transition: (session: SessionTaupe) => SessionTaupe): void {
    const actuelle = this.etat();
    if (actuelle === null) {
      return;
    }
    const suivante = transition(actuelle);
    if (suivante !== actuelle) {
      this.enregistrer(suivante);
    }
  }

  private enregistrer(session: SessionTaupe): void {
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_TAUPE, session);
  }
}
