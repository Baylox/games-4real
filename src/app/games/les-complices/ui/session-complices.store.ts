import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HORLOGE } from '../../../core/horloge.token';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../../../core/toucher/toucher';
import type { Configuration, Paire } from '../domaine/types';
import { CLE_SESSION_COMPLICES } from '../session/cles';
import { lireDejaVus, retenir } from '../session/deja-vus';
import { ALIBIS, QUESTIONS, RELANCES } from '../session/donnees';
import { partieAReprendre } from '../session/reprise';
import {
  choisirLaCarteARelire,
  demarrerSession,
  passerALaSuite,
  passerLaCarte,
  rejouer,
  relireUneCarte,
  reprendreLaDiscussion,
  reveler,
  voirLaCarte,
  voter,
} from '../session/session';
import type { SessionComplices } from '../session/types';
import { estSessionComplices } from '../session/validation';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const LISTES = { alibis: ALIBIS, questions: QUESTIONS, relances: RELANCES };

const estSessionOuRien = (valeur: unknown): valeur is SessionComplices | null =>
  valeur === null || estSessionComplices(valeur);

/** La clé de l'écran ne dépend pas des teintes : une teinte quelconque suffit pour la calculer. */
const ecranDe = (session: SessionComplices): string =>
  cleDeLEcran(vueDeLaPartie(session, () => 'or'));

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque transition. Ce jeu ne rapporte pas
 * de points : une partie finie ne va ni au classement ni à l'historique de la soirée.
 */
@Injectable()
export class SessionComplicesStore {
  private readonly stockage = inject(StockageService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);

  private readonly etat = signal<SessionComplices | null>(
    this.stockage.lire<SessionComplices | null>(CLE_SESSION_COMPLICES, null, estSessionOuRien),
  );

  /**
   * Heure d'arrivée de l'écran en cours : un geste du pouce trop rapproché est ignoré, y compris
   * l'ouverture d'une carte, qui n'en change pas.
   */
  private readonly arrivee = signal(this.horloge());

  readonly session = this.etat.asReadonly();
  readonly arriveeEcran = this.arrivee.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));

  demarrer(configuration: Configuration): void {
    enregistrerDernierJeu(this.stockage, 'les-complices');
    this.commencer(demarrerSession(configuration, LISTES, lireDejaVus(this.stockage), this.alea));
  }

  voirLaCarte(): void {
    this.appliquer(voirLaCarte);
  }

  passerLaCarte(): void {
    this.appliquerDuPouce(passerLaCarte);
  }

  passerALaSuite(): void {
    this.appliquerDuPouce(passerALaSuite);
  }

  relireUneCarte(): void {
    this.appliquerDuPouce(relireUneCarte);
  }

  choisirLaCarteARelire(joueur: number): void {
    this.appliquerDuPouce((session) => choisirLaCarteARelire(session, joueur));
  }

  reprendreLaDiscussion(): void {
    this.appliquerDuPouce(reprendreLaDiscussion);
  }

  voter(paire: Paire): void {
    this.appliquerDuPouce((session) => voter(session, paire));
  }

  reveler(): void {
    this.appliquerDuPouce(reveler);
  }

  rejouer(): void {
    const session = this.etat();
    if (session !== null && !this.tropRapproche()) {
      this.commencer(rejouer(session, LISTES, lireDejaVus(this.stockage), this.alea));
    }
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_COMPLICES);
  }

  /**
   * « Retour à l’accueil » de l'écran de fin : ignoré s'il suit de trop près l'arrivée de l'écran.
   * Vrai si la partie est quittée.
   */
  quitterDuPouce(): boolean {
    if (this.tropRapproche()) {
      return false;
    }
    this.quitter();
    return true;
  }

  /** Une partie neuve : ses alibis et ses questions ne reviendront pas de sitôt. */
  private commencer(session: SessionComplices): void {
    retenir(this.stockage, LISTES, session);
    this.enregistrer(session);
  }

  private tropRapproche(): boolean {
    return toucherTropRapproche(this.arrivee(), this.horloge());
  }

  /**
   * Geste qui change d'écran. Les prénoms et les boutons se succèdent au même endroit : celui qui
   * suit de trop près l'arrivée de l'écran est un double toucher, et il est ignoré.
   */
  private appliquerDuPouce(transition: (session: SessionComplices) => SessionComplices): void {
    if (!this.tropRapproche()) {
      this.appliquer(transition);
    }
  }

  private appliquer(transition: (session: SessionComplices) => SessionComplices): void {
    const actuelle = this.etat();
    if (actuelle === null) {
      return;
    }
    const suivante = transition(actuelle);
    if (suivante !== actuelle) {
      this.enregistrer(suivante);
    }
  }

  private enregistrer(session: SessionComplices): void {
    const precedente = this.etat();
    if (precedente === null || ecranDe(precedente) !== ecranDe(session)) {
      this.arrivee.set(this.horloge());
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_COMPLICES, session);
  }
}
