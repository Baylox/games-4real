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
import { donneesAvecFamille } from '../session/mots-famille';
import { enregistrerReglages } from '../session/reglages';
import { rejouerAvecFamille } from '../session/rejouer-avec-famille';
import { partieAReprendre } from '../session/reprise';
import {
  arriverSurLEcran,
  changerDEcran,
  continuerApresRevelation,
  demarrerSession,
  direLaReponse,
  eliminer,
  passerAuJoueurSuivant,
  passerAuVote,
  lancerLeChrono,
  passerLaParole,
  toucherDuPouce,
  toucherTropTot,
  trancherDevinette,
  voirMot,
} from '../session/session';
import type { SessionIntrus } from '../session/types';
import { estSessionIntrus } from '../session/validation';
import {
  commencerVoteSecret,
  eliminerLeDesigne,
  enqueter,
  prendreLeTelephone,
  revoterEntreExAequo,
  voterEnSecret,
} from '../session/vote-secret';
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
      arriverSurLEcran(
        demarrerSession(
          configuration,
          donneesAvecFamille(DONNEES_INTRUS, this.motsFamille.paires()),
          historique,
          this.alea,
        ),
        this.horloge,
      ),
    );
  }

  /** Voir son mot ne change pas d'écran : l'instant d'arrivée reste celui de la distribution. */
  voirMot(): void {
    this.appliquer(voirMot);
  }

  /** Comme « Passer au vote », « Continuer » et la fin de la devinette : ignoré juste après l'arrivée de l'écran. */
  joueurSuivant(): void {
    this.appliquerDuPouce((session) => passerAuJoueurSuivant(session, this.alea));
  }

  /** Indices chronométrés : la table a lu l'écran, le chrono du premier joueur part de ce toucher. */
  lancerLeChrono(): void {
    this.appliquerDuPouce(lancerLeChrono);
  }

  /** Indices chronométrés : la parole passe au suivant, et son chrono part de ce toucher. */
  passerLaParole(): void {
    this.appliquerDuPouce(passerLaParole);
  }

  passerAuVote(): void {
    this.appliquerDuPouce((session) => passerAuVote(session, this.horloge));
  }

  eliminer(idJoueur: number): void {
    this.appliquerEtArriver((session) => eliminer(session, idJoueur));
  }

  /** Vote secret : la discussion est finie, le téléphone part chez le premier votant. */
  commencerVoteSecret(): void {
    this.appliquerDuPouce(commencerVoteSecret);
  }

  /** « C’est moi », souvent sous le doigt qui vient de confirmer le vote précédent. */
  prendreLeTelephone(): void {
    this.appliquerDuPouce(prendreLeTelephone);
  }

  voterEnSecret(idJoueur: number): void {
    this.appliquerEtArriver((session) => voterEnSecret(session, idJoueur));
  }

  /** L'enquêteur, devant son bulletin, apprend si ce joueur a le mot des civils. */
  enqueter(idJoueur: number): void {
    this.appliquerEtArriver((session) => enqueter(session, idJoueur));
  }

  revoterEntreExAequo(): void {
    this.appliquerDuPouce(revoterEntreExAequo);
  }

  eliminerLeDesigne(): void {
    this.appliquerDuPouce(eliminerLeDesigne);
  }

  continuer(): void {
    this.appliquerDuPouce((session) => continuerApresRevelation(session, this.alea));
  }

  /** L'éliminé a dit son mot : c'est enregistré aussitôt, recharger la page ne redonne pas d'essai. */
  direLaReponse(): void {
    this.appliquerDuPouce(direLaReponse);
  }

  /** « C’est ça » ou « Ce n’est pas ça », ignoré juste après l'arrivée du mot des civils. */
  trancherDevinette(motTrouve: boolean): void {
    this.appliquerDuPouce((session) => trancherDevinette(session, motTrouve, this.alea));
  }

  rejouer(): void {
    this.appliquerEtArriver((session) =>
      rejouerAvecFamille(session, DONNEES_INTRUS, this.motsFamille.paires(), this.alea),
    );
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_INTRUS);
  }

  /**
   * « Retour à l’accueil » de l'écran de fin, sous le doigt qui vient de toucher « Voir les
   * résultats » : ignoré s'il suit de trop près l'arrivée de l'écran. Vrai si la partie est quittée.
   */
  quitterDuPouce(): boolean {
    const actuelle = this.etat();
    if (actuelle !== null && toucherTropTot(actuelle, this.horloge)) {
      return false;
    }
    this.quitter();
    return true;
  }

  private appliquerDuPouce(transition: (session: SessionIntrus) => SessionIntrus): void {
    this.appliquer((session) => toucherDuPouce(session, transition, this.horloge));
  }

  private appliquerEtArriver(transition: (session: SessionIntrus) => SessionIntrus): void {
    this.appliquer((session) => changerDEcran(session, transition, this.horloge));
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
