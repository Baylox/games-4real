import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HORLOGE } from '../../../core/horloge.token';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../domaine/toucher';
import type { Configuration } from '../domaine/types';
import { CLE_SESSION_FAUSSAIRES } from '../session/cles';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  accuser,
  demarrerSession,
  departager,
  faireConfiance,
  passerALaNuit,
  passerAuVote,
  poserLaCarte,
  rejouer,
  reveler,
  suite,
  suiteDuDebat,
  voirTelegramme,
  voter,
} from '../session/session';
import type { SessionFaussaires } from '../session/types';
import { estSessionFaussaires } from '../session/validation';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionFaussaires | null =>
  valeur === null || estSessionFaussaires(valeur);

/** La clé de l'écran ne dépend pas des teintes : une teinte quelconque suffit pour la calculer. */
const ecranDe = (session: SessionFaussaires): string =>
  cleDeLEcran(vueDeLaPartie(session, () => 'or'));

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque transition. Ce jeu ne rapporte pas
 * de points : une partie finie ne va ni au classement ni à l'historique de la soirée.
 */
@Injectable()
export class SessionFaussairesStore {
  private readonly stockage = inject(StockageService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);

  private readonly etat = signal<SessionFaussaires | null>(
    this.stockage.lire<SessionFaussaires | null>(CLE_SESSION_FAUSSAIRES, null, estSessionOuRien),
  );

  /** Heure d'arrivée de l'écran en cours : un geste du pouce trop rapproché est ignoré. */
  private arriveeDeLEcran = this.horloge();

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));

  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, 'les-faussaires');
    this.enregistrer(demarrerSession(configuration, this.alea));
  }

  voirTelegramme(): void {
    this.appliquer(voirTelegramme);
  }

  poserLaCarte(): void {
    this.appliquerDuPouce((session) => poserLaCarte(session, this.horloge));
  }

  faireConfiance(joueur: number): void {
    this.appliquerDuPouce((session) => faireConfiance(session, joueur, this.horloge));
  }

  /** Vers l'accusation, ou droit à la nuit suivante si la table n'accuse qu'à la fin. */
  finirLeDebat(): void {
    this.appliquerDuPouce((session) =>
      suiteDuDebat(session) === 'vote' ? passerAuVote(session) : passerALaNuit(session, this.alea),
    );
  }

  accuser(joueur: number): void {
    this.appliquerDuPouce((session) => accuser(session, joueur));
  }

  voter(suspect: number): void {
    this.appliquerDuPouce((session) => voter(session, suspect));
  }

  departager(joueur: number): void {
    this.appliquerDuPouce((session) => departager(session, joueur));
  }

  reveler(): void {
    this.appliquerDuPouce(reveler);
  }

  suite(): void {
    this.appliquerDuPouce((session) => suite(session, this.alea));
  }

  rejouer(): void {
    this.appliquerDuPouce((session) => rejouer(session, this.alea));
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_FAUSSAIRES);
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
   * ne changent pas d'écran, comme ouvrir la carte du télégramme.
   */
  toucherAccepte(): boolean {
    return !toucherTropRapproche(this.arriveeDeLEcran, this.horloge());
  }

  /**
   * Geste qui change d'écran. Les prénoms et les boutons se succèdent au même endroit : celui qui
   * suit de trop près l'arrivée de l'écran est un double toucher, et il est ignoré.
   */
  private appliquerDuPouce(transition: (session: SessionFaussaires) => SessionFaussaires): void {
    if (this.toucherAccepte()) {
      this.appliquer(transition);
    }
  }

  private appliquer(transition: (session: SessionFaussaires) => SessionFaussaires): void {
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

  private enregistrer(session: SessionFaussaires): void {
    const precedente = this.etat();
    if (precedente === null || ecranDe(precedente) !== ecranDe(session)) {
      this.arriveeDeLEcran = this.horloge();
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_FAUSSAIRES, session);
  }
}
