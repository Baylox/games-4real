import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE } from '../../../core/horloge.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../domaine/toucher';
import type { Configuration } from '../domaine/types';
import { CLE_SESSION_DE_1_A_10, CLE_THEMES_JOUES_DE_1_A_10 } from '../session/cles';
import { THEMES_DE_1_A_10 } from '../session/donnees';
import { resultatDeLaPartie } from '../session/lecture';
import { partieAReprendre } from '../session/reprise';
import {
  demarrerSession,
  descendreJoueur,
  joueurSuivant,
  mancheSuivante,
  monterJoueur,
  passerAuRangement,
  rejouer,
  validerLOrdre,
  voirNumero,
} from '../session/session';
import type { SessionDe1A10 } from '../session/types';
import { estSessionDe1A10 } from '../session/validation';
import { partiePourHistorique } from './historique-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionDe1A10 | null =>
  valeur === null || estSessionDe1A10(valeur);

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

/** L'écran affiché : il change avec la phase, et avec le joueur qui lit son numéro. */
const ecranDe = (session: SessionDe1A10): string =>
  session.etape.phase === 'lecture'
    ? `lecture-${session.manche}-${session.etape.joueur}`
    : `${session.etape.phase}-${session.manche}`;

/** Fourni au niveau de la route du jeu : persiste la session à chaque transition. */
@Injectable()
export class SessionDe1A10Store {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);

  private readonly etat = signal<SessionDe1A10 | null>(
    this.stockage.lire<SessionDe1A10 | null>(CLE_SESSION_DE_1_A_10, null, estSessionOuRien),
  );

  /** Heure d'arrivée de l'écran en cours : un geste du pouce trop rapproché est ignoré. */
  private arriveeDeLEcran = this.horloge();

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));

  demarrer(configuration: Configuration): void {
    const themesJoues = this.stockage.lire<readonly string[]>(
      CLE_THEMES_JOUES_DE_1_A_10,
      [],
      estListeDeTextes,
    );
    this.enregistrer(demarrerSession(configuration, THEMES_DE_1_A_10, themesJoues, this.alea));
  }

  voirNumero(): void {
    this.appliquer(voirNumero);
  }

  joueurSuivant(): void {
    this.appliquerDuPouce(joueurSuivant);
  }

  passerAuRangement(): void {
    this.appliquerDuPouce(passerAuRangement);
  }

  monter(place: number): void {
    this.appliquer((session) => monterJoueur(session, place));
  }

  descendre(place: number): void {
    this.appliquer((session) => descendreJoueur(session, place));
  }

  validerLOrdre(): void {
    this.appliquerDuPouce(validerLOrdre);
  }

  mancheSuivante(): void {
    this.appliquerDuPouce((session) => mancheSuivante(session, THEMES_DE_1_A_10, this.alea));
  }

  rejouer(): void {
    this.appliquerDuPouce((session) => rejouer(session, THEMES_DE_1_A_10, this.alea));
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_DE_1_A_10);
  }

  /**
   * Geste de la zone du pouce, qui change d'écran. Les boutons se succèdent au même endroit :
   * celui qui suit de trop près l'arrivée de l'écran est un double toucher, et il est ignoré.
   */
  private appliquerDuPouce(transition: (session: SessionDe1A10) => SessionDe1A10): void {
    if (!toucherTropRapproche(this.arriveeDeLEcran, this.horloge())) {
      this.appliquer(transition);
    }
  }

  private appliquer(transition: (session: SessionDe1A10) => SessionDe1A10): void {
    const actuelle = this.etat();
    if (actuelle === null) {
      return;
    }
    const suivante = transition(actuelle);
    if (suivante === actuelle) {
      return;
    }
    // Seul le passage à l'écran de fin donne les points : le relire ne les redonne pas.
    if (suivante.etape.phase === 'fin' && actuelle.etape.phase !== 'fin') {
      const { joueurs } = resultatDeLaPartie(suivante);
      this.scores.ajouter(joueurs.map(({ prenom, points }) => ({ prenom, points })));
      this.historique.ajouter(partiePourHistorique(suivante));
    }
    this.enregistrer(suivante);
  }

  private enregistrer(session: SessionDe1A10): void {
    const precedente = this.etat();
    if (precedente === null || ecranDe(precedente) !== ecranDe(session)) {
      this.arriveeDeLEcran = this.horloge();
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_DE_1_A_10, session);
    this.stockage.ecrire(CLE_THEMES_JOUES_DE_1_A_10, session.themesJoues);
  }
}
