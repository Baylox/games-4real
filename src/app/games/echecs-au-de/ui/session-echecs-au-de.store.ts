import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE } from '../../../core/horloge.token';
import { HORLOGE_MONOTONE } from '../../../core/horloge-monotone.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import { creerParisDuJeu } from '../../../shared/paris/paris-du-jeu';
import type { Configuration } from '../domaine/types';
import { CLE_SESSION_ECHECS_AU_DE } from '../session/cles';
import { resultatDeLaPartie } from '../session/lecture';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  commencer,
  constaterChute,
  coupJoue,
  declarerFin,
  demarrerSession,
  interrompre,
  lancerLeDe,
  mettreEnPause,
  relancer,
  reprendre,
  revanche,
} from '../session/session';
import type { Declaration, Instant, SessionEchecsAuDe } from '../session/types';
import { estSessionEchecsAuDe } from '../session/validation';
import { JEU_ECHECS_AU_DE, partiePourHistorique } from './historique-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionEchecsAuDe | null =>
  valeur === null || estSessionEchecsAuDe(valeur);

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque geste. La pièce tirée est
 * enregistrée aussitôt : recharger la page ne la retire pas. Avec la pendule, le temps se mesure
 * comme à La pendule d’échecs : un tour trouvé en cours à la création du store (page rechargée,
 * écran quitté puis repris) est décompté à l'heure murale, et la partie revient en pause.
 */
@Injectable()
export class SessionEchecsAuDeStore {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly murale = inject(HORLOGE);
  private readonly monotone = inject(HORLOGE_MONOTONE);
  private readonly alea = inject(ALEA);

  private readonly etat = signal<SessionEchecsAuDe | null>(
    this.stockage.lire<SessionEchecsAuDe | null>(CLE_SESSION_ECHECS_AU_DE, null, estSessionOuRien),
  );

  readonly session = this.etat.asReadonly();
  /** « Le pari de la table », enregistré à côté de la session. */
  readonly paris = creerParisDuJeu(JEU_ECHECS_AU_DE, this.etat()?.configuration.prenoms);
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));
  /** Vrai pour une partie avec la pendule. */
  readonly avecPendule = computed(() => this.etat()?.configuration.avecPendule === true);
  /** Vrai quand un temps s'écoule : avec la pendule, pendant un tour. */
  readonly enTour = computed(() => this.avecPendule() && this.etat()?.etape.phase === 'tour');

  constructor() {
    if (this.etat()?.etape.phase === 'tour') {
      this.appliquer((session) => interrompre(session, this.murale()));
    }
  }

  /** L'instant présent, sur les deux horloges. */
  instant(): Instant {
    return { murale: this.murale(), monotone: this.monotone() };
  }

  /** Le téléphone retient aussi les joueurs de la partie, et le jeu comme dernier lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, JEU_ECHECS_AU_DE);
    this.enregistrer(demarrerSession(configuration));
    this.ouvrirLesParis(configuration);
  }

  /** Vrai si le dé est lancé : faux pour un toucher ignoré. */
  lancerLeDe(): boolean {
    return this.appliquer((session) => lancerLeDe(session, this.alea, this.instant()));
  }

  /** Vrai si le tour est passé : faux pour un toucher ignoré (double toucher). */
  coupJoue(): boolean {
    return this.appliquer((session) => coupJoue(session, this.instant()));
  }

  /** Vrai si le dé est relancé : faux pour un toucher ignoré (double toucher). */
  relancer(): boolean {
    return this.appliquer((session) => relancer(session, this.alea, this.instant()));
  }

  /** « Commencer », avec la pendule : le temps des blancs se met à couler. */
  commencer(): void {
    this.appliquer((session) => commencer(session, this.instant()));
  }

  /** Avec la pendule, constate la chute du temps du joueur au trait. */
  verifierLeTemps(): void {
    this.appliquer((session) => constaterChute(session, this.instant()));
  }

  /** Arrête les deux temps, si l'un s'écoule. */
  mettreEnPause(): void {
    if (this.enTour()) {
      this.appliquer((session) => mettreEnPause(session, this.instant()));
    }
  }

  reprendre(): void {
    this.appliquer((session) => reprendre(session, this.instant()));
  }

  declarer(declaration: Declaration): void {
    this.appliquer((session) => declarerFin(session, declaration, this.instant()));
  }

  /** La revanche est retenue comme une partie lancée : « Rejouer » à l'accueil la reprend. */
  revanche(): void {
    this.appliquer(revanche);
    const session = this.etat();
    if (session !== null) {
      enregistrerReglages(this.stockage, session.configuration);
      this.ouvrirLesParis(session.configuration);
    }
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_ECHECS_AU_DE);
    this.paris.oublier();
  }

  /**
   * Ceux qui regardent parient avant le premier coup. Ici, ni mat ni pari sur la fin, même quand
   * le temps peut tomber avec la pendule.
   */
  private ouvrirLesParis(configuration: Configuration): void {
    this.paris.ouvrir(configuration.prenoms, []);
  }

  /** Applique la transition ; vrai si elle a changé la session. */
  private appliquer(transition: (session: SessionEchecsAuDe) => SessionEchecsAuDe): boolean {
    const actuelle = this.etat();
    if (actuelle === null) {
      return false;
    }
    const suivante = transition(actuelle);
    if (suivante === actuelle) {
      return false;
    }
    // Seul le passage à l'écran de fin donne les points : le relire ne les redonne pas.
    if (suivante.etape.phase === 'fin' && actuelle.etape.phase !== 'fin') {
      const { joueurs } = resultatDeLaPartie(suivante);
      this.scores.ajouter(joueurs.map(({ prenom, points }) => ({ prenom, points })));
      this.historique.ajouter(partiePourHistorique(suivante));
    }
    this.enregistrer(suivante);
    return true;
  }

  private enregistrer(session: SessionEchecsAuDe): void {
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_ECHECS_AU_DE, session);
  }
}
