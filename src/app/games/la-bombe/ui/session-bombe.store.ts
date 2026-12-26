import { computed, inject, Injectable, signal } from '@angular/core';
import { ALEA } from '../../../core/alea.token';
import { enregistrerDernierJeu } from '../../../core/dernier-jeu/dernier-jeu';
import { HistoriqueService } from '../../../core/historique/historique.service';
import { HORLOGE } from '../../../core/horloge.token';
import { ScoresService } from '../../../core/scores/scores.service';
import { StockageService } from '../../../core/stockage/stockage.service';
import { toucherTropRapproche } from '../domaine/passage';
import type { Configuration } from '../domaine/types';
import { CLE_SESSION_BOMBE, CLE_THEMES_JOUES_BOMBE } from '../session/cles';
import { themesAJouer } from '../session/donnees';
import { resultatDeLaPartie } from '../session/lecture';
import { enregistrerReglages } from '../session/reglages';
import { partieAReprendre } from '../session/reprise';
import {
  actualiser,
  allumerLaMeche,
  demarrerSession,
  mancheSuivante,
  mettreLaMecheEnPause,
  montrerLeTheme,
  passerLeTelephone,
  reprendreLaMeche,
  rejouer,
} from '../session/session';
import type { SessionBombe } from '../session/types';
import { estSessionBombe } from '../session/validation';
import { partiePourHistorique } from './historique-partie';
import { ThemesFamilleService } from './themes-famille.service';

const estSessionOuRien = (valeur: unknown): valeur is SessionBombe | null =>
  valeur === null || estSessionBombe(valeur);

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

/** Fourni au niveau de la route du jeu : persiste la session à chaque transition. */
@Injectable()
export class SessionBombeStore {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);
  /** Relus à chaque tirage : un thème retiré entre deux manches ne sort plus. */
  private readonly themesFamille = inject(ThemesFamilleService).themes;
  private readonly etat = signal<SessionBombe | null>(
    this.stockage.lire<SessionBombe | null>(CLE_SESSION_BOMBE, null, estSessionOuRien),
  );

  readonly session = this.etat.asReadonly();
  readonly enCours = computed(() => this.etat() !== null);
  /** Vrai pour une partie arrêtée en chemin : une partie finie ne se reprend pas. */
  readonly aReprendre = computed(() => partieAReprendre(this.etat()));
  /**
   * Vrai quand la mèche vient de passer à l'explosion et que la table n'a pas encore eu son
   * son d’explosion. Réafficher une explosion déjà annoncée (rechargement, « Reprendre la partie ») ne
   * le rallume pas.
   */
  private readonly explosionEnAttente = signal(false);
  readonly explosionAAnnoncer = this.explosionEnAttente.asReadonly();

  constructor() {
    // Après un rechargement : si l'heure de l'explosion est passée, la bombe a déjà explosé.
    this.actualiser();
  }

  /** Le téléphone retient aussi les réglages de la partie, et La bombe comme dernier jeu lancé. */
  demarrer(configuration: Configuration): void {
    enregistrerReglages(this.stockage, configuration);
    enregistrerDernierJeu(this.stockage, 'la-bombe');
    const themesJoues = this.stockage.lire<readonly string[]>(
      CLE_THEMES_JOUES_BOMBE,
      [],
      estListeDeTextes,
    );
    this.enregistrer(
      demarrerSession(
        configuration,
        themesAJouer(configuration, this.themesFamille()),
        themesJoues,
        this.alea,
        this.horloge,
      ),
    );
  }

  montrerLeTheme(): void {
    this.appliquer((session) => montrerLeTheme(session, this.horloge));
  }

  allumerLaMeche(): void {
    this.appliquer((session) => allumerLaMeche(session, this.alea, this.horloge));
  }

  passerLeTelephone(): void {
    this.appliquer((session) => passerLeTelephone(session, this.alea, this.horloge));
  }

  /** À appeler régulièrement pendant que la mèche brûle : constate l'explosion à l'heure gardée. */
  actualiser(): void {
    this.appliquer((session) => actualiser(session, this.horloge));
  }

  /** L'écran de la partie est quitté ou caché : la mèche s'arrête, le temps restant est gardé. */
  mettreLaMecheEnPause(): void {
    this.appliquer((session) => mettreLaMecheEnPause(session, this.horloge));
  }

  /** Retour à l'écran de la partie : la mèche repart avec le temps qui restait. */
  reprendreLaMeche(): void {
    this.appliquer((session) => reprendreLaMeche(session, this.horloge));
  }

  mancheSuivante(): void {
    this.appliquer((session) =>
      mancheSuivante(
        session,
        themesAJouer(session.configuration, this.themesFamille()),
        this.alea,
        this.horloge,
      ),
    );
  }

  rejouer(): void {
    this.appliquer((session) =>
      rejouer(
        session,
        themesAJouer(session.configuration, this.themesFamille()),
        this.alea,
        this.horloge,
      ),
    );
  }

  /** Le son d’explosion et la vibration sont partis : ils ne repartiront pas pour cette explosion. */
  explosionAnnoncee(): void {
    this.explosionEnAttente.set(false);
  }

  quitter(): void {
    this.explosionEnAttente.set(false);
    this.etat.set(null);
    this.stockage.supprimer(CLE_SESSION_BOMBE);
  }

  /**
   * « Retour à l’accueil » de l'écran de fin, sous le doigt qui vient de toucher « Voir les
   * résultats » : ignoré s'il suit de trop près l'arrivée de l'écran. Vrai si la partie est quittée.
   */
  quitterDuPouce(): boolean {
    const actuelle = this.etat();
    if (actuelle !== null && toucherTropRapproche(actuelle.dernierGeste, this.horloge)) {
      return false;
    }
    this.quitter();
    return true;
  }

  private appliquer(transition: (session: SessionBombe) => SessionBombe): void {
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
    // Seul le passage de la mèche à l'explosion appelle le son d’explosion : la relire reste silencieux.
    this.explosionEnAttente.set(
      suivante.etape.phase === 'explosion' && actuelle.etape.phase === 'meche',
    );
    this.enregistrer(suivante);
  }

  private enregistrer(session: SessionBombe): void {
    this.etat.set(session);
    this.stockage.ecrire(CLE_SESSION_BOMBE, session);
    this.stockage.ecrire(CLE_THEMES_JOUES_BOMBE, session.themesJoues);
  }
}
