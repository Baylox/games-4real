import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE } from '../../../core/horloge.token';
import { HORLOGE_MONOTONE } from '../../../core/horloge-monotone.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import { creerParisDuJeu } from '../../../shared/paris/paris-du-jeu';
import type { Configuration, Joueur, Piece } from '../domaine/types';
import { CLE_SESSION_PAIRE } from '../session/cles';
import { resultatDeLaPartie } from '../session/lecture';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  accuser,
  commencer,
  constaterChute,
  declarerFin,
  declarerPrise,
  demarrerSession,
  interrompre,
  mettreEnPause,
  paireVue,
  prendreEnMain,
  reprendre,
  revanche,
  toucher,
} from '../session/session';
import type { Declaration, Instant, SessionPaire } from '../session/types';
import { estSessionPaire } from '../session/validation';
import { evenementEntre, type Evenement } from './evenements';
import { JEU_PAIRE, partiePourHistorique } from './historique-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionPaire | null =>
  valeur === null || estSessionPaire(valeur);

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque geste, paires comprises. Avec
 * la pendule, le temps se mesure comme à La pendule d’échecs : un tour trouvé en cours à la
 * création du store (page rechargée, écran quitté puis repris) est décompté à l'heure murale, et
 * la partie revient en pause.
 */
@Injectable()
export class SessionPaireStore {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly alea = inject(ALEA);
  private readonly murale = inject(HORLOGE);
  private readonly monotone = inject(HORLOGE_MONOTONE);

  private readonly etat = signal<SessionPaire | null>(
    this.stockage.lire<SessionPaire | null>(CLE_SESSION_PAIRE, null, estSessionOuRien),
  );

  readonly session = this.etat.asReadonly();
  /** « Le pari de la table », enregistré à côté de la session. */
  readonly paris = creerParisDuJeu(JEU_PAIRE, this.etat()?.configuration.prenoms);
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));
  /** Vrai quand un temps s'écoule : avec la pendule, pendant un tour. */
  readonly enTour = computed(() => {
    const session = this.etat();
    return session?.configuration.avecPendule === true && session.etape.phase === 'tour';
  });

  constructor() {
    if (this.etat()?.etape.phase === 'tour') {
      this.appliquer((session) => interrompre(session, this.murale()));
    }
  }

  /** L'instant présent, sur les deux horloges. */
  instant(): Instant {
    return { murale: this.murale(), monotone: this.monotone() };
  }

  /** Le téléphone retient aussi les réglages de la partie, et le jeu comme dernier jeu lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, JEU_PAIRE);
    this.enregistrer(demarrerSession(configuration, this.alea));
    this.ouvrirLesParis(configuration);
  }

  prendreEnMain(): void {
    this.appliquer(prendreEnMain);
  }

  paireVue(): void {
    this.appliquer(paireVue);
  }

  commencer(): void {
    this.appliquer((session) => commencer(session, this.instant()));
  }

  /** Le joueur touche sa moitié pour finir son tour. */
  toucher(joueur: Joueur): Evenement | null {
    const instant = this.instant();
    return this.appliquer((session) => toucher(session, joueur, instant));
  }

  /** « J’ai pris… » : ignoré hors du tour de ce joueur, comme un toucher en retard. */
  declarerPrise(joueur: Joueur, piece: Piece): Evenement | null {
    if (!this.aLeTrait(joueur)) {
      return null;
    }
    return this.appliquer((session) => declarerPrise(session, joueur, piece, this.instant()));
  }

  /** « J’accuse » : ignoré hors du tour de ce joueur. */
  accuser(joueur: Joueur, piece: Piece): Evenement | null {
    if (!this.aLeTrait(joueur)) {
      return null;
    }
    return this.appliquer((session) => accuser(session, joueur, piece, this.instant()));
  }

  /** Avec la pendule, constate la chute du temps du joueur au trait. */
  verifierLeTemps(): Evenement | null {
    return this.appliquer((session) => constaterChute(session, this.instant()));
  }

  /** Arrête les deux temps, si l'un s'écoule. */
  mettreEnPause(): Evenement | null {
    if (!this.enTour()) {
      return null;
    }
    return this.appliquer((session) => mettreEnPause(session, this.instant()));
  }

  reprendre(): void {
    this.appliquer((session) => reprendre(session, this.instant()));
  }

  declarer(declaration: Declaration): Evenement | null {
    return this.appliquer((session) => declarerFin(session, this.instant(), declaration));
  }

  /** La revanche est retenue comme une partie lancée : « Rejouer » à l'accueil la reprend. */
  revanche(): void {
    this.appliquer((session) => revanche(session, this.alea));
    const session = this.etat();
    if (session !== null) {
      enregistrerReglages(this.stockage, session.configuration);
      this.ouvrirLesParis(session.configuration);
    }
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_PAIRE);
    this.paris.oublier();
  }

  /** Ceux qui regardent parient avant le premier coup, aussi sur les fins que le jeu connaît. */
  private ouvrirLesParis(configuration: Configuration): void {
    const { prenoms, avecPendule } = configuration;
    this.paris.ouvrir(prenoms, [
      'paire',
      'mat',
      ...(avecPendule ? (['temps'] as const) : []),
      'nulle',
    ]);
  }

  private aLeTrait(joueur: Joueur): boolean {
    const etape = this.etat()?.etape;
    return etape?.phase === 'tour' && etape.joueur === joueur;
  }

  /** Applique la transition ; rend ce qui vient de se passer, pour le son et la vibration. */
  private appliquer(transition: (session: SessionPaire) => SessionPaire): Evenement | null {
    const actuelle = this.etat();
    if (actuelle === null) {
      return null;
    }
    const suivante = transition(actuelle);
    if (suivante === actuelle) {
      return null;
    }
    // Seul le passage à l'écran de fin donne les points : le relire ne les redonne pas.
    if (suivante.etape.phase === 'fin' && actuelle.etape.phase !== 'fin') {
      const { joueurs } = resultatDeLaPartie(suivante);
      this.scores.ajouter(joueurs.map(({ prenom, points }) => ({ prenom, points })));
      this.historique.ajouter(partiePourHistorique(suivante));
    }
    this.enregistrer(suivante);
    return evenementEntre(actuelle, suivante);
  }

  private enregistrer(session: SessionPaire): void {
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_PAIRE, session);
  }
}
