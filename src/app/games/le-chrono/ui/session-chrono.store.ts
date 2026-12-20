import { computed, inject, Injectable, signal } from '@angular/core';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE_MONOTONE } from '../../../core/horloge-monotone.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../domaine/toucher';
import type { Configuration } from '../domaine/types';
import { CLE_SESSION_CHRONO } from '../session/cles';
import { resultatDeLaPartie } from '../session/lecture';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  arreter,
  cEstMoi,
  demarrerSession,
  interrompre,
  mancheSuivante,
  partir,
  rejouer,
} from '../session/session';
import type { SessionChrono } from '../session/types';
import { estSessionChrono } from '../session/validation';
import { cleDeLEcran } from './ecran';
import { partiePourHistorique } from './historique-partie';
import { vueDeLaPartie } from './vue-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionChrono | null =>
  valeur === null || estSessionChrono(valeur);

/** La clé de l'écran ne dépend pas des teintes : une teinte quelconque suffit pour la calculer. */
const ecranDe = (session: SessionChrono): string => cleDeLEcran(vueDeLaPartie(session, () => 'or'));

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque geste. Le temps vient d'une
 * horloge monotone, dont les heures ne valent que dans la page qui les a lues : un essai trouvé en
 * cours à la création du store (page rechargée) est donc annulé. Le store survit aux navigations :
 * l'écran de partie annule aussi l'essai en cours quand on le quitte.
 */
@Injectable()
export class SessionChronoStore {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly horloge = inject(HORLOGE_MONOTONE);

  private readonly etat = signal<SessionChrono | null>(
    this.stockage.lire<SessionChrono | null>(CLE_SESSION_CHRONO, null, estSessionOuRien),
  );

  /** Heure d'arrivée de l'écran en cours : un toucher trop rapproché est ignoré. */
  private arriveeDeLEcran = this.horloge();

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));
  /** L'heure du départ du chrono en cours, `null` hors d'un essai lancé. Jamais affichée. */
  readonly depart = computed(() => {
    const etape = this.etat()?.etape;
    return etape?.phase === 'chrono' ? etape.depart : null;
  });

  constructor() {
    this.interrompreLEssai();
  }

  /** Un essai coupé avant « Stop » est annulé : le joueur le recommence depuis le début. */
  interrompreLEssai(): void {
    const session = this.etat();
    if (session !== null && session.etape.phase === 'chrono') {
      this.enregistrer(interrompre(session));
    }
  }

  /** L'heure de l'horloge du chrono. */
  maintenant(): number {
    return this.horloge();
  }

  /** Le téléphone retient aussi les réglages de la partie, et Le chrono comme dernier jeu lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, 'le-chrono');
    this.enregistrer(demarrerSession(configuration));
  }

  cEstMoi(): void {
    this.appliquerDuPouce(cEstMoi);
  }

  partir(): void {
    this.appliquerDuPouce((session) => partir(session, this.horloge()));
  }

  /** « Stop » n'est jamais ignoré : l'heure est lue au toucher même. Vrai s'il a été pris. */
  arreter(): boolean {
    const maintenant = this.horloge();
    if (this.depart() === null) {
      return false;
    }
    return this.appliquer((session) => arreter(session, maintenant));
  }

  mancheSuivante(): void {
    this.appliquerDuPouce(mancheSuivante);
  }

  rejouer(): void {
    this.appliquerDuPouce(rejouer);
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_CHRONO);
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

  /** Un geste qui suit de trop près l'arrivée de l'écran est un double toucher : il est ignoré. */
  private appliquerDuPouce(transition: (session: SessionChrono) => SessionChrono): boolean {
    if (toucherTropRapproche(this.arriveeDeLEcran, this.horloge())) {
      return false;
    }
    return this.appliquer(transition);
  }

  private appliquer(transition: (session: SessionChrono) => SessionChrono): boolean {
    const actuelle = this.etat();
    if (actuelle === null) {
      return false;
    }
    const suivante = transition(actuelle);
    // Seul le passage à l'écran de fin donne les points : le relire ne les redonne pas.
    if (suivante.etape.phase === 'fin' && actuelle.etape.phase !== 'fin') {
      const { joueurs } = resultatDeLaPartie(suivante);
      this.scores.ajouter(joueurs.map(({ prenom, points }) => ({ prenom, points })));
      this.historique.ajouter(partiePourHistorique(suivante));
    }
    this.enregistrer(suivante);
    return true;
  }

  private enregistrer(session: SessionChrono): void {
    const precedente = this.etat();
    if (precedente === null || ecranDe(precedente) !== ecranDe(session)) {
      this.arriveeDeLEcran = this.horloge();
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_CHRONO, session);
  }
}
