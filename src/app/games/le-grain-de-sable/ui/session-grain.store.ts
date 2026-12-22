import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HORLOGE_MONOTONE } from '../../../core/horloge-monotone.token';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../../le-chrono/domaine/toucher';
import type { Configuration, Ecart } from '../domaine/types';
import { CLE_QUESTIONS_POSEES_GRAIN, CLE_SESSION_GRAIN } from '../session/cles';
import { QUESTIONS_GRAIN } from '../session/donnees';
import { partieAReprendre } from '../session/reprise';
import {
  annoncer,
  arreter,
  cEstMoi,
  comparerLesAnnonces,
  continuer,
  corrigerLAnnonce,
  demarrerSession,
  finirLEssai,
  interrompre,
  joueurSuivant,
  partir,
  passerAuVote,
  passerLeTelephone,
  rejouer,
  voirEcart,
  voirRole,
  voter,
} from '../session/session';
import type { SessionGrain } from '../session/types';
import { estSessionGrain } from '../session/validation';
import { cleDuToucher } from './ecran';
import { vueDeLaPartie } from './vue-partie';

type Transition = (session: SessionGrain) => SessionGrain;

const estSessionOuRien = (valeur: unknown): valeur is SessionGrain | null =>
  valeur === null || estSessionGrain(valeur);

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

/** La clé ne dépend pas des teintes : une teinte quelconque suffit pour la calculer. */
const toucherDe = (session: SessionGrain): string =>
  cleDuToucher(vueDeLaPartie(session, () => 'or'));

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque geste. Le jeu ne rapporte
 * aucun point : rien ne va au classement ni à l'historique de la soirée. Les heures de l'horloge
 * monotone ne valent que dans la page qui les a lues : un essai trouvé en cours à la création du
 * store (page rechargée) est coupé.
 */
@Injectable()
export class SessionGrainStore {
  private readonly stockage = inject(StockageService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE_MONOTONE);

  private readonly etat = signal<SessionGrain | null>(
    this.stockage.lire<SessionGrain | null>(CLE_SESSION_GRAIN, null, estSessionOuRien),
  );

  /** Heure à laquelle les boutons ont changé de rôle : un toucher trop rapproché est ignoré. */
  private arriveeDesBoutons = this.horloge();

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));
  /** L'heure du départ de l'essai en cours, `null` hors d'un essai lancé. Jamais affichée. */
  readonly depart = computed(() => {
    const etape = this.etat()?.etape;
    return etape?.phase === 'chrono' ? etape.depart : null;
  });

  constructor() {
    this.interrompreLEssai();
  }

  /** L'heure de l'horloge de l'essai. */
  maintenant(): number {
    return this.horloge();
  }

  /** Le téléphone retient aussi Le grain de sable comme dernier jeu lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerDernierJeu(this.stockage, 'le-grain-de-sable');
    this.commencer(
      demarrerSession(configuration, QUESTIONS_GRAIN, this.questionsPosees(), this.alea),
    );
  }

  voirRole(): void {
    this.appliquer(voirRole);
  }

  joueurSuivant(): void {
    this.appliquerDuPouce(joueurSuivant);
  }

  cEstMoi(): void {
    this.appliquerDuPouce(cEstMoi);
  }

  partir(): void {
    this.appliquerDuPouce((session) => partir(session, this.horloge()));
  }

  /** « Stop » n'est jamais ignoré : l'heure est lue au toucher même. */
  arreter(): void {
    const maintenant = this.horloge();
    if (this.depart() !== null) {
      this.appliquer((session) => arreter(session, maintenant));
    }
  }

  /** Vrai si l'essai est fini : sa durée est passée, ou il n'y en avait pas en cours. */
  finirLEssai(): boolean {
    if (this.depart() !== null) {
      this.appliquer((session) => finirLEssai(session, this.horloge()));
    }
    return this.depart() === null;
  }

  /** L'écran est quitté : l'essai recommence, ou garde son écart si « Stop » a été touché. */
  interrompreLEssai(): void {
    this.appliquer(interrompre);
  }

  voirEcart(): void {
    this.appliquer(voirEcart);
  }

  passerLeTelephone(): void {
    this.appliquerDuPouce(passerLeTelephone);
  }

  annoncer(ecart: Ecart): void {
    this.appliquerDuPouce((session) => annoncer(session, ecart));
  }

  corrigerLAnnonce(): void {
    this.appliquerDuPouce(corrigerLAnnonce);
  }

  comparerLesAnnonces(): void {
    this.appliquerDuPouce(comparerLesAnnonces);
  }

  continuer(): void {
    this.appliquerDuPouce(continuer);
  }

  passerAuVote(): void {
    this.appliquerDuPouce(passerAuVote);
  }

  voter(suspect: number): void {
    this.appliquerDuPouce((session) => voter(session, suspect));
  }

  rejouer(): void {
    const session = this.etat();
    if (session !== null && !this.tropRapproche()) {
      this.commencer(rejouer(session, QUESTIONS_GRAIN, this.questionsPosees(), this.alea));
    }
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_GRAIN);
  }

  /** « Retour à l’accueil » de l'écran de fin. Vrai si la partie est quittée. */
  quitterDuPouce(): boolean {
    if (this.tropRapproche()) {
      return false;
    }
    this.quitter();
    return true;
  }

  private questionsPosees(): readonly string[] {
    return this.stockage.lire<readonly string[]>(CLE_QUESTIONS_POSEES_GRAIN, [], estListeDeTextes);
  }

  /** Une partie neuve : ses questions sont comptées parmi celles que l'appareil a posées. */
  private commencer(session: SessionGrain): void {
    const anciennes = this.questionsPosees().filter((texte) => !session.questions.includes(texte));
    // Une fois tout le fichier passé, seules les questions de cette partie restent écartées.
    const toutes = anciennes.length + session.questions.length >= QUESTIONS_GRAIN.length;
    this.stockage.ecrire(
      CLE_QUESTIONS_POSEES_GRAIN,
      toutes ? session.questions : [...anciennes, ...session.questions],
    );
    this.enregistrer(session);
  }

  private tropRapproche(): boolean {
    return toucherTropRapproche(this.arriveeDesBoutons, this.horloge());
  }

  private appliquerDuPouce(transition: Transition): void {
    if (!this.tropRapproche()) {
      this.appliquer(transition);
    }
  }

  private appliquer(transition: Transition): void {
    const actuelle = this.etat();
    const suivante = actuelle === null ? null : transition(actuelle);
    if (suivante !== null && suivante !== actuelle) {
      this.enregistrer(suivante);
    }
  }

  private enregistrer(session: SessionGrain): void {
    const precedente = this.etat();
    if (precedente === null || toucherDe(precedente) !== toucherDe(session)) {
      this.arriveeDesBoutons = this.horloge();
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_GRAIN, session);
  }
}
