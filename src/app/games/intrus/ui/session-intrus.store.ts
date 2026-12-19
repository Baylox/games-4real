import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE } from '../../../core/horloge.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import type { Configuration } from '../domaine/types';
import { CLE_HISTORIQUE_INTRUS, CLE_SESSION_INTRUS } from '../session/cles';
import { DONNEES_INTRUS } from '../session/donnees';
import { resultatDeLaPartie } from '../session/lecture';
import { rejouerAvecFamille } from '../session/mots-famille';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  continuerApresRevelation,
  demarrerSession,
  eliminer,
  passerAuJoueurSuivant,
  passerAuVote,
  proposerMot,
  validerDevinette,
  voirMot,
} from '../session/session';
import type { SessionIntrus } from '../session/types';
import { estSessionIntrus } from '../session/validation';
import { partiePourHistorique } from './historique-partie';
import { MotsFamilleService } from './mots-famille.service';

const estSessionOuRien = (valeur: unknown): valeur is SessionIntrus | null =>
  valeur === null || estSessionIntrus(valeur);

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

/** Fourni au niveau de la route du jeu : persiste la session à chaque transition. */
@Injectable()
export class SessionIntrusStore {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly motsFamille = inject(MotsFamilleService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);
  private readonly etat = signal<SessionIntrus | null>(
    this.stockage.lire<SessionIntrus | null>(CLE_SESSION_INTRUS, null, estSessionOuRien),
  );

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));

  /**
   * Les paires de la famille rejoignent les mots du jeu au moment de tirer la paire. Le téléphone
   * retient aussi les réglages de la partie, et L'intrus comme dernier jeu lancé.
   */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, 'intrus');
    const historique = this.stockage.lire<readonly string[]>(
      CLE_HISTORIQUE_INTRUS,
      [],
      estListeDeTextes,
    );
    this.enregistrer(
      demarrerSession(configuration, this.motsFamille.donnees(), historique, this.alea),
    );
  }

  voirMot(): void {
    this.appliquer(voirMot);
  }

  joueurSuivant(): void {
    this.appliquer((session) => passerAuJoueurSuivant(session, this.alea));
  }

  passerAuVote(): void {
    this.appliquer((session) => passerAuVote(session, this.horloge));
  }

  eliminer(idJoueur: number): void {
    this.appliquer((session) => eliminer(session, idJoueur));
  }

  continuer(): void {
    this.appliquer((session) => continuerApresRevelation(session, this.alea));
  }

  /** La réponse est enregistrée aussitôt : recharger la page ne permet pas d'en proposer une autre. */
  proposerMot(reponse: string): void {
    this.appliquer((session) => proposerMot(session, reponse));
  }

  validerDevinette(): void {
    this.appliquer((session) => validerDevinette(session, this.alea));
  }

  rejouer(): void {
    this.appliquer((session) =>
      rejouerAvecFamille(session, DONNEES_INTRUS, this.motsFamille.paires(), this.alea),
    );
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_INTRUS);
  }

  private appliquer(transition: (session: SessionIntrus) => SessionIntrus): void {
    const actuelle = this.etat();
    if (actuelle === null) {
      return;
    }
    const suivante = transition(actuelle);
    if (suivante === actuelle) {
      return;
    }
    if (suivante.etape.phase === 'fin' && actuelle.etape.phase !== 'fin') {
      const { joueurs } = resultatDeLaPartie(suivante);
      this.scores.ajouter(joueurs.map(({ prenom, points }) => ({ prenom, points })));
      this.historique.ajouter(partiePourHistorique(suivante));
    }
    this.enregistrer(suivante);
  }

  private enregistrer(session: SessionIntrus): void {
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_INTRUS, session);
    this.stockage.ecrire(CLE_HISTORIQUE_INTRUS, session.pairesJouees);
  }
}
