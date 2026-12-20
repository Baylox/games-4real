import { computed, inject, Injectable, signal } from '@angular/core';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE } from '../../../core/horloge.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import type { Couleur } from '../domaine/couleurs';
import { toucherTropRapproche } from '../domaine/toucher';
import type { Configuration } from '../domaine/types';
import { CLE_SESSION_GUIRLANDE } from '../session/cles';
import { resultatDeLaPartie } from '../session/lecture';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  cEstMoi,
  continuer,
  demarrerSession,
  mancheSuivante,
  rejouer,
  toucher,
} from '../session/session';
import type { SessionGuirlande } from '../session/types';
import { estSessionGuirlande } from '../session/validation';
import { cleDeLEcran } from './ecran';
import { partiePourHistorique } from './historique-partie';
import { vueDeLaPartie } from './vue-partie';

const estSessionOuRien = (valeur: unknown): valeur is SessionGuirlande | null =>
  valeur === null || estSessionGuirlande(valeur);

/** La clé de l'écran ne dépend pas des teintes : une teinte quelconque suffit pour la calculer. */
const ecranDe = (session: SessionGuirlande): string =>
  cleDeLEcran(vueDeLaPartie(session, () => 'or'));

/** Fourni au niveau de la route du jeu : persiste la session à chaque geste. */
@Injectable()
export class SessionGuirlandeStore {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly horloge = inject(HORLOGE);

  private readonly etat = signal<SessionGuirlande | null>(
    this.stockage.lire<SessionGuirlande | null>(CLE_SESSION_GUIRLANDE, null, estSessionOuRien),
  );

  /** Heure d'arrivée de l'écran en cours : un toucher trop rapproché est ignoré. */
  private arriveeDeLEcran = this.horloge();

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));

  /** Le téléphone retient aussi les réglages de la partie, et La guirlande comme dernier jeu lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, 'la-guirlande');
    this.enregistrer(demarrerSession(configuration));
  }

  cEstMoi(): void {
    this.appliquerDuPouce(cEstMoi);
  }

  /** Vrai si la papillote a été prise en compte, faux pour un toucher ignoré. */
  toucher(couleur: Couleur): boolean {
    return this.appliquerDuPouce((session) => toucher(session, couleur));
  }

  continuer(): void {
    this.appliquerDuPouce(continuer);
  }

  mancheSuivante(): void {
    this.appliquerDuPouce(mancheSuivante);
  }

  rejouer(): void {
    this.appliquerDuPouce(rejouer);
  }

  /**
   * L'écran affiché arrive maintenant : quand la partie retient un instant l'écran précédent, pour
   * montrer la papillote accrochée, le délai anti double toucher part de l'écran qui la remplace.
   */
  ecranArrive(): void {
    this.arriveeDeLEcran = this.horloge();
  }

  quitter(): void {
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_GUIRLANDE);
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
   * Un geste qui suit de trop près l'arrivée de l'écran est un double toucher : il est ignoré. Les
   * papillotes touchées pendant un tour ne changent pas d'écran : on peut les enchaîner vite.
   */
  private appliquerDuPouce(transition: (session: SessionGuirlande) => SessionGuirlande): boolean {
    if (toucherTropRapproche(this.arriveeDeLEcran, this.horloge())) {
      return false;
    }
    return this.appliquer(transition);
  }

  private appliquer(transition: (session: SessionGuirlande) => SessionGuirlande): boolean {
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

  private enregistrer(session: SessionGuirlande): void {
    const precedente = this.etat();
    if (precedente === null || ecranDe(precedente) !== ecranDe(session)) {
      this.arriveeDeLEcran = this.horloge();
    }
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_GUIRLANDE, session);
  }
}
