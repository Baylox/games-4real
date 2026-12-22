import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HORLOGE } from '../../../core/horloge.token';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../../../core/toucher/toucher';
import type { Configuration, Tuyau } from '../domaine/types';
import { CLE_SESSION_NUIT } from '../session/cles';
import { lireDejaVus, retenir } from '../session/deja-vus';
import { LISTES } from '../session/donnees';
import { partieAReprendre } from '../session/reprise';
import {
  accuser,
  avancerLAppel,
  choisirLaCarteARelire,
  commencerLaNuit,
  compterLesTableaux,
  decrocher,
  demarrerSession,
  departager,
  designer,
  egaliteALAccusation,
  passerALaDesignation,
  passerApresLeCompte,
  passerAuxAccuses,
  passerLaCarte,
  passerLeRepondeur,
  poursuivreLeRecit,
  raconter,
  rejouer,
  relireLeTuyau,
  relireUneCarte,
  reprendre,
  revenirEnArriere,
  voirLaCarte,
} from '../session/session';
import type { SessionNuit } from '../session/types';
import { estSessionNuit } from '../session/validation';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionNuit | null =>
  valeur === null || estSessionNuit(valeur);

/** La clé de l'écran ne dépend pas des teintes : une teinte quelconque suffit pour la calculer. */
const ecranDe = (session: SessionNuit): string => cleDeLEcran(vueDeLaPartie(session, () => 'or'));

/**
 * Fourni au niveau de la route du jeu : persiste la session à chaque transition. Ce jeu ne rapporte
 * pas de points : une partie finie ne va ni au classement ni à l'historique de la soirée.
 */
@Injectable()
export class SessionNuitStore {
  private readonly stockage = inject(StockageService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);

  private readonly etat = signal<SessionNuit | null>(
    this.stockage.lire<SessionNuit | null>(CLE_SESSION_NUIT, null, estSessionOuRien),
  );
  /**
   * Un appel repris (rechargement, page quittée, tuyau à relire) s'ouvre sur un écran neutre : le
   * tuyau attend que la bonne personne ait repris le téléphone.
   */
  private readonly couverture = signal(this.etat()?.etape.phase === 'appel');

  /** Heure d'arrivée de l'écran en cours : un geste du pouce trop rapproché est ignoré. */
  private arriveeDeLEcran = this.horloge();

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));
  readonly appelCouvert = this.couverture.asReadonly();

  demarrer(configuration: Configuration): void {
    enregistrerDernierJeu(this.stockage, 'ne-quittez-pas');
    this.commencer(demarrerSession(configuration, LISTES, lireDejaVus(this.stockage), this.alea));
  }

  voirLaCarte(): void {
    this.appliquer(voirLaCarte);
  }

  passerLaCarte(): void {
    this.appliquerDuPouce(passerLaCarte);
  }

  commencerLaNuit(): void {
    this.appliquerDuPouce(commencerLaNuit);
  }

  decrocher(): void {
    this.appliquerDuPouce((session) => decrocher(session, this.alea));
  }

  avancerLAppel(): void {
    this.appliquerDuPouce(avancerLAppel);
  }

  relireLeTuyau(): void {
    this.appliquerDuPouce((session) => {
      this.couverture.set(true);
      return relireLeTuyau(session);
    });
  }

  /** La page passe en arrière-plan ou l'écran de partie est quitté : au retour, le tuyau est caché. */
  couvrirLAppel(): void {
    if (this.etat()?.etape.phase === 'appel') {
      this.couverture.set(true);
    }
  }

  reprendreLAppel(): void {
    if (!this.tropRapproche()) {
      this.arriveeDeLEcran = this.horloge();
      this.couverture.set(false);
    }
  }

  raconter(recit: Tuyau): void {
    this.appliquerDuPouce((session) => raconter(session, recit, this.alea));
  }

  passerLeRepondeur(): void {
    this.appliquerDuPouce(passerLeRepondeur);
  }

  passerALaDesignation(): void {
    this.appliquerDuPouce(passerALaDesignation);
  }

  designer(joueur: number): void {
    this.appliquerDuPouce((session) => designer(session, joueur));
  }

  departager(exAequo: readonly number[]): void {
    this.appliquerDuPouce((session) => departager(session, exAequo, this.alea));
  }

  revenirEnArriere(): void {
    this.appliquerDuPouce(revenirEnArriere);
  }

  compterLesTableaux(): void {
    this.appliquerDuPouce(compterLesTableaux);
  }

  passerApresLeCompte(): void {
    this.appliquerDuPouce(passerApresLeCompte);
  }

  passerAuxAccuses(): void {
    this.appliquerDuPouce(passerAuxAccuses);
  }

  accuser(accuses: readonly number[]): void {
    this.appliquerDuPouce((session) => accuser(session, accuses));
  }

  egaliteALAccusation(): void {
    this.appliquerDuPouce(egaliteALAccusation);
  }

  poursuivreLeRecit(): void {
    this.appliquerDuPouce(poursuivreLeRecit);
  }

  relireUneCarte(): void {
    this.appliquerDuPouce(relireUneCarte);
  }

  choisirLaCarteARelire(joueur: number): void {
    this.appliquerDuPouce((session) => choisirLaCarteARelire(session, joueur));
  }

  reprendre(): void {
    this.appliquerDuPouce(reprendre);
  }

  rejouer(): void {
    const session = this.etat();
    if (session !== null && !this.tropRapproche()) {
      this.commencer(rejouer(session, LISTES, lireDejaVus(this.stockage), this.alea));
    }
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_NUIT);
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

  /** Une partie neuve : ses questions ne reviendront pas de sitôt. */
  private commencer(session: SessionNuit): void {
    this.couverture.set(false);
    retenir(this.stockage, LISTES, session.fiches);
    this.enregistrer(session);
  }

  private tropRapproche(): boolean {
    return toucherTropRapproche(this.arriveeDeLEcran, this.horloge());
  }

  /**
   * Geste qui change d'écran. Les boutons se succèdent au même endroit : celui qui suit de trop
   * près l'arrivée de l'écran est un double toucher, et il est ignoré.
   */
  private appliquerDuPouce(transition: (session: SessionNuit) => SessionNuit): void {
    if (!this.tropRapproche()) {
      this.appliquer(transition);
    }
  }

  private appliquer(transition: (session: SessionNuit) => SessionNuit): void {
    const actuelle = this.etat();
    if (actuelle === null) {
      return;
    }
    const suivante = transition(actuelle);
    if (suivante !== actuelle) {
      this.enregistrer(suivante);
    }
  }

  private enregistrer(session: SessionNuit): void {
    const precedente = this.etat();
    if (precedente === null || ecranDe(precedente) !== ecranDe(session)) {
      this.arriveeDeLEcran = this.horloge();
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_NUIT, session);
  }
}
