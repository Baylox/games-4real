import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE } from '../../../core/horloge.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../domaine/toucher';
import type { Configuration } from '../domaine/types';
import { CLE_QUESTIONS_POSEES_COMPLICE, CLE_SESSION_COMPLICE } from '../session/cles';
import { questionsAJouer } from '../session/donnees';
import { resultatDeLaPartie } from '../session/lecture';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  commencerLeQuiz,
  demarrerSession,
  joueurSuivant,
  mancheSuivante,
  passerAuVote,
  rejouer,
  repondre,
  voirRole,
  voter,
} from '../session/session';
import type { SessionComplice } from '../session/types';
import { estSessionComplice } from '../session/validation';
import { cleDeLEcran } from './ecran';
import { partiePourHistorique } from './historique-partie';
import { vueDeLaPartie } from './vue-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionComplice | null =>
  valeur === null || estSessionComplice(valeur);

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

/** La clé de l'écran ne dépend pas des teintes : une teinte quelconque suffit pour la calculer. */
const ecranDe = (session: SessionComplice): string =>
  cleDeLEcran(vueDeLaPartie(session, () => 'or'));

/** Fourni au niveau de la route du jeu : persiste la session à chaque transition. */
@Injectable()
export class SessionCompliceStore {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);

  private readonly etat = signal<SessionComplice | null>(
    this.stockage.lire<SessionComplice | null>(CLE_SESSION_COMPLICE, null, estSessionOuRien),
  );

  /** Heure d'arrivée de l'écran en cours : un geste du pouce trop rapproché est ignoré. */
  private arriveeDeLEcran = this.horloge();

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));

  /** Le téléphone retient aussi les réglages de la partie, et Le complice comme dernier jeu lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, 'le-complice');
    const questionsPosees = this.stockage.lire<readonly string[]>(
      CLE_QUESTIONS_POSEES_COMPLICE,
      [],
      estListeDeTextes,
    );
    this.enregistrer(
      demarrerSession(configuration, questionsAJouer(configuration), questionsPosees, this.alea),
    );
  }

  voirRole(): void {
    this.appliquer(voirRole);
  }

  joueurSuivant(): void {
    this.appliquerDuPouce(joueurSuivant);
  }

  commencerLeQuiz(): void {
    this.appliquerDuPouce(commencerLeQuiz);
  }

  repondre(choix: number): void {
    this.appliquerDuPouce((session) => repondre(session, choix));
  }

  passerAuVote(): void {
    this.appliquerDuPouce(passerAuVote);
  }

  voter(suspect: number): void {
    this.appliquerDuPouce((session) => voter(session, suspect));
  }

  mancheSuivante(): void {
    this.appliquerDuPouce((session) =>
      mancheSuivante(session, questionsAJouer(session.configuration), this.alea),
    );
  }

  rejouer(): void {
    this.appliquerDuPouce((session) =>
      rejouer(session, questionsAJouer(session.configuration), this.alea),
    );
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_COMPLICE);
  }

  /**
   * « Retour à l’accueil » de l'écran de fin, sous le doigt qui vient de toucher « Voir les
   * résultats » : ignoré s'il suit de trop près l'arrivée de l'écran. Vrai si la partie est quittée.
   */
  quitterDuPouce(): boolean {
    if (toucherTropRapproche(this.arriveeDeLEcran, this.horloge())) {
      return false;
    }
    this.quitter();
    return true;
  }

  /**
   * Geste qui change d'écran. Les réponses et les boutons se succèdent au même endroit : celui qui
   * suit de trop près l'arrivée de l'écran est un double toucher, et il est ignoré.
   */
  private appliquerDuPouce(transition: (session: SessionComplice) => SessionComplice): void {
    if (!toucherTropRapproche(this.arriveeDeLEcran, this.horloge())) {
      this.appliquer(transition);
    }
  }

  private appliquer(transition: (session: SessionComplice) => SessionComplice): void {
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

  private enregistrer(session: SessionComplice): void {
    const precedente = this.etat();
    if (precedente === null || ecranDe(precedente) !== ecranDe(session)) {
      this.arriveeDeLEcran = this.horloge();
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_COMPLICE, session);
    this.stockage.ecrire(CLE_QUESTIONS_POSEES_COMPLICE, session.questionsPosees);
  }
}
