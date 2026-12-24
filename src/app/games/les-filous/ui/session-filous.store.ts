import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HORLOGE } from '../../../core/horloge.token';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../domaine/toucher';
import type { Configuration, Contrat } from '../domaine/types';
import { CLE_SESSION_FILOUS } from '../session/cles';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  accuser,
  annulerDernierPli,
  choisirContrat,
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  contratDe,
  corrigerPli,
  demarrerSession,
  devoiler,
  noterAnnonce,
  noterPli,
  ouvrirLesAccusations,
  rejouer,
  suite,
  verdictSuivant,
} from '../session/session';
import type { SessionFilous } from '../session/types';
import { estSessionFilous } from '../session/validation';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionFilous | null =>
  valeur === null || estSessionFilous(valeur);

/** La clé de l'écran ne dépend pas des teintes : une teinte quelconque suffit pour la calculer. */
const ecranDe = (session: SessionFilous): string => cleDeLEcran(vueDeLaPartie(session, () => 'or'));

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque transition. Les points de ce jeu
 * restent dans la partie : finie, elle ne va ni au classement ni à l'historique de la soirée.
 */
@Injectable()
export class SessionFilousStore {
  private readonly stockage = inject(StockageService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);

  private readonly etat = signal<SessionFilous | null>(
    this.stockage.lire<SessionFilous | null>(CLE_SESSION_FILOUS, null, estSessionOuRien),
  );

  /** Heure d'arrivée de l'écran en cours : un geste du pouce trop rapproché est ignoré. */
  private arriveeDeLEcran = this.horloge();

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));

  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, 'les-filous');
    this.enregistrer(demarrerSession(configuration, this.alea));
  }

  commencerLaManche(): void {
    this.appliquerDuPouce(commencerLaManche);
  }

  choisirContrat(contrat: Contrat): void {
    this.appliquerDuPouce((session) => choisirContrat(session, contrat));
  }

  noterAnnonce(joueur: number, contrat: Contrat): void {
    this.appliquerDuPouce((session) => noterAnnonce(session, joueur, contrat));
  }

  commencerLesPlis(): void {
    this.appliquerDuPouce(commencerLesPlis);
  }

  noterPli(gagnant: number): void {
    this.appliquerDuPouce((session) => noterPli(session, gagnant));
  }

  annulerDernierPli(): void {
    this.appliquerDuPouce(annulerDernierPli);
  }

  corrigerPli(rang: number, gagnant: number): void {
    this.appliquer((session) => corrigerPli(session, rang, gagnant));
  }

  confirmerLeCompte(): void {
    this.appliquerDuPouce(confirmerLeCompte);
  }

  ouvrirLesAccusations(): void {
    this.appliquerDuPouce(ouvrirLesAccusations);
  }

  accuser(cible: number, contrat: Contrat): void {
    this.appliquerDuPouce((session) => accuser(session, cible, contrat));
  }

  devoiler(): void {
    this.appliquerDuPouce(devoiler);
  }

  verdictSuivant(): void {
    this.appliquerDuPouce(verdictSuivant);
  }

  suite(): void {
    this.appliquerDuPouce((session) => suite(session, this.alea));
  }

  /** Le contrat de ce joueur, lu seulement quand il demande à le relire. */
  contratDe(joueur: number): Contrat | null {
    const session = this.etat();
    return session === null ? null : contratDe(session, joueur);
  }

  rejouer(): void {
    this.appliquerDuPouce((session) => rejouer(session, this.alea));
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_FILOUS);
  }

  /**
   * « Retour à l’accueil » de l'écran de fin : ignoré s'il suit de trop près l'arrivée de l'écran.
   * Vrai si la partie est quittée.
   */
  quitterDuPouce(): boolean {
    if (!this.toucherAccepte()) {
      return false;
    }
    this.quitter();
    return true;
  }

  /**
   * Vrai si un geste du pouce arrive assez loin de l'arrivée de l'écran. Sert aussi aux gestes qui
   * ne changent pas la session, comme « C’est moi » au passage du téléphone.
   */
  toucherAccepte(): boolean {
    return !toucherTropRapproche(this.arriveeDeLEcran, this.horloge());
  }

  /**
   * Geste qui change d'écran. Les prénoms et les boutons se succèdent au même endroit : celui qui
   * suit de trop près l'arrivée de l'écran est un double toucher, et il est ignoré.
   */
  private appliquerDuPouce(transition: (session: SessionFilous) => SessionFilous): void {
    if (this.toucherAccepte()) {
      this.appliquer(transition);
    }
  }

  private appliquer(transition: (session: SessionFilous) => SessionFilous): void {
    const actuelle = this.etat();
    if (actuelle === null) {
      return;
    }
    const suivante = transition(actuelle);
    if (suivante === actuelle) {
      return;
    }
    this.enregistrer(suivante);
  }

  private enregistrer(session: SessionFilous): void {
    const precedente = this.etat();
    if (precedente === null || ecranDe(precedente) !== ecranDe(session)) {
      this.arriveeDeLEcran = this.horloge();
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_FILOUS, session);
  }
}
