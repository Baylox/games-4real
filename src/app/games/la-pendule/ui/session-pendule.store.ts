import { computed, inject, Injectable, signal } from '@angular/core';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE } from '../../../core/horloge.token';
import { HORLOGE_MONOTONE } from '../../../core/horloge-monotone.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import { creerParisDuJeu } from '../../../shared/paris/paris-du-jeu';
import type { Configuration, Joueur } from '../domaine/types';
import { CLE_SESSION_PENDULE } from '../session/cles';
import { resultatDeLaPartie } from '../session/lecture';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  commencer,
  constaterChute,
  declarerFin,
  demarrerSession,
  interrompre,
  mettreEnPause,
  reprendre,
  revanche,
  toucher,
} from '../session/session';
import type { Declaration, Instant, SessionPendule } from '../session/types';
import { estSessionPendule } from '../session/validation';
import { JEU_PENDULE, partiePourHistorique } from './historique-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionPendule | null =>
  valeur === null || estSessionPendule(valeur);

const tombeAuTemps = (avant: SessionPendule, apres: SessionPendule): boolean =>
  avant.etape.phase !== 'fin' &&
  apres.etape.phase === 'fin' &&
  apres.etape.issue.comment === 'temps';

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque geste. Le temps se mesure à
 * l'horloge monotone ; l'heure murale, gardée avec, sert seule après un rechargement. Un tour
 * trouvé en cours à la création du store (page rechargée, écran quitté puis repris) est donc
 * décompté à l'heure murale, et la partie revient en pause.
 */
@Injectable()
export class SessionPenduleStore {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly murale = inject(HORLOGE);
  private readonly monotone = inject(HORLOGE_MONOTONE);

  private readonly etat = signal<SessionPendule | null>(
    this.stockage.lire<SessionPendule | null>(CLE_SESSION_PENDULE, null, estSessionOuRien),
  );

  readonly session = this.etat.asReadonly();
  /** « Le pari de la table », enregistré à côté de la session. */
  readonly paris = creerParisDuJeu(JEU_PENDULE, this.etat()?.configuration.prenoms);
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));
  /** Vrai quand un temps s'écoule. */
  readonly enTour = computed(() => this.etat()?.etape.phase === 'tour');

  constructor() {
    if (this.etat()?.etape.phase === 'tour') {
      this.appliquer((session) => interrompre(session, this.murale()));
    }
  }

  /** L'instant présent, sur les deux horloges. */
  instant(): Instant {
    return { murale: this.murale(), monotone: this.monotone() };
  }

  /** Le téléphone retient aussi les réglages de la partie, et la pendule comme dernier jeu lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, JEU_PENDULE);
    this.enregistrer(demarrerSession(configuration));
    this.ouvrirLesParis(configuration);
  }

  commencer(): void {
    this.appliquer((session) => commencer(session, this.instant()));
  }

  /** Le joueur touche sa moitié. Vrai si son temps était tombé : il vient de perdre. */
  toucher(joueur: Joueur): boolean {
    const instant = this.instant();
    return this.appliquer((session) => toucher(session, joueur, instant));
  }

  /** Vrai si le temps du joueur au trait vient de tomber à zéro. */
  verifierLeTemps(): boolean {
    return this.appliquer((session) => constaterChute(session, this.instant()));
  }

  /** Arrête les deux temps, si l'un s'écoule. Vrai si le temps était tombé. */
  mettreEnPause(): boolean {
    if (!this.enTour()) {
      return false;
    }
    return this.appliquer((session) => mettreEnPause(session, this.instant()));
  }

  reprendre(): void {
    this.appliquer((session) => reprendre(session, this.instant()));
  }

  declarer(declaration: Declaration): void {
    this.appliquer((session) => declarerFin(session, this.instant(), declaration));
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
    this.stockage.supprimer(CLE_SESSION_PENDULE);
    this.paris.oublier();
  }

  /** Ceux qui regardent parient avant le premier coup, aussi sur les fins que le jeu connaît. */
  private ouvrirLesParis(configuration: Configuration): void {
    this.paris.ouvrir(configuration.prenoms, ['mat', 'temps', 'nulle']);
  }

  /** Applique la transition ; vrai si elle a fait tomber un temps à zéro. */
  private appliquer(transition: (session: SessionPendule) => SessionPendule): boolean {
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
    return tombeAuTemps(actuelle, suivante);
  }

  private enregistrer(session: SessionPendule): void {
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_PENDULE, session);
  }
}
