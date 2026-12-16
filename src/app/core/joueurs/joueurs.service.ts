import { computed, inject, Injectable, signal } from '@angular/core';
import { HistoriqueService } from '../historique/historique.service';
import { ScoresService } from '../scores/scores.service';
import { StockageService } from '../stockage/stockage.service';
import {
  accorderCouleurs,
  CLE_COULEURS_DES_JOUEURS,
  estListeDeCouleurs,
  lireCouleurs,
  renommerCouleur,
  type CouleurDuJoueur,
} from './couleurs';
import {
  ajouterJoueur,
  basculerPause,
  CLE_JOUEURS,
  CLE_JOUEURS_EN_PAUSE,
  deplacerJoueur,
  ErreurJoueurs,
  estListeDePauses,
  estListeDePrenoms,
  fairePasserEnTete,
  joueursPresents,
  lirePauses,
  MAXIMUM_JOUEURS,
  memePrenom,
  nettoyerPrenom,
  peutTirerQuiCommence,
  renommerEnPause,
  renommerJoueur,
  retirerJoueur,
  tirerQuiCommence,
  type CodeErreurJoueurs,
} from './joueurs';

@Injectable({ providedIn: 'root' })
export class JoueursService {
  private readonly stockage = inject(StockageService);
  private readonly scores = inject(ScoresService);
  private readonly historique = inject(HistoriqueService);
  private readonly etat = signal<readonly string[]>(
    this.stockage.lire<readonly string[]>(CLE_JOUEURS, [], estListeDePrenoms),
  );
  private readonly pauses = signal<readonly string[]>(
    lirePauses(
      this.etat(),
      this.stockage.lire<readonly string[]>(CLE_JOUEURS_EN_PAUSE, [], estListeDePauses),
    ),
  );
  private readonly teintes = signal<readonly CouleurDuJoueur[]>(
    lireCouleurs(
      this.etat(),
      this.stockage.lire<readonly CouleurDuJoueur[] | null>(
        CLE_COULEURS_DES_JOUEURS,
        null,
        estListeDeCouleurs,
      ),
    ),
  );

  constructor() {
    // Au premier chargement, chacun reçoit la couleur de sa place : on la garde aussitôt.
    this.enregistrerCouleurs(this.teintes());
  }

  /** Tous les joueurs inscrits, dans l'ordre de la table, en pause ou non. */
  readonly prenoms = this.etat.asReadonly();
  /** Les joueurs mis de côté : ils gardent leur place et leurs points. */
  readonly enPause = this.pauses.asReadonly();
  /** La couleur de chaque joueur, reçue à son inscription : elle le suit quelle que soit sa place. */
  readonly couleurs = this.teintes.asReadonly();
  /** Les joueurs à qui un jeu distribue une nouvelle partie. */
  readonly presents = computed(() => joueursPresents(this.etat(), this.pauses()));
  readonly complet = computed(() => this.etat().length >= MAXIMUM_JOUEURS);
  readonly peutTirerQuiCommence = computed(() => peutTirerQuiCommence(this.etat(), this.pauses()));

  ajouter(prenom: string): CodeErreurJoueurs | null {
    const erreur = this.appliquer(() => ajouterJoueur(this.etat(), prenom));
    if (erreur === null) {
      this.enregistrerCouleurs(this.teintes());
    }
    return erreur;
  }

  renommer(index: number, prenom: string): CodeErreurJoueurs | null {
    const ancien = this.etat()[index];
    const erreur = this.appliquer(() => renommerJoueur(this.etat(), index, prenom));
    if (erreur === null) {
      this.scores.renommer(ancien, nettoyerPrenom(prenom));
      this.historique.renommer(ancien, nettoyerPrenom(prenom));
      this.enregistrerPauses(renommerEnPause(this.pauses(), ancien, prenom));
      this.enregistrerCouleurs(renommerCouleur(this.teintes(), ancien, prenom));
    }
    return erreur;
  }

  retirer(index: number): void {
    const prenom = this.etat()[index];
    if (this.appliquer(() => retirerJoueur(this.etat(), index)) === null) {
      this.scores.retirer(prenom);
      this.historique.retirer(prenom);
      this.enregistrerPauses(this.pauses());
      this.enregistrerCouleurs(this.teintes());
    }
  }

  /** Met le joueur en pause, ou le fait reprendre s'il l'était déjà. */
  basculerPause(index: number): void {
    try {
      this.enregistrerPauses(basculerPause(this.etat(), this.pauses(), index));
    } catch (erreur) {
      if (!(erreur instanceof ErreurJoueurs)) {
        throw erreur;
      }
    }
  }

  /**
   * Remplace toute la liste, par exemple par celle d'un autre téléphone. Ceux qui ne sont plus
   * dans la liste quittent aussi le classement et l'historique, comme un joueur retiré.
   */
  remplacer(prenoms: readonly string[], enPause: readonly string[]): void {
    if (!estListeDePrenoms(prenoms)) {
      return;
    }
    const partants = this.etat().filter(
      (prenom) => !prenoms.some((autre) => memePrenom(autre, prenom)),
    );
    this.etat.set([...prenoms]);
    this.stockage.ecrire(CLE_JOUEURS, prenoms);
    for (const prenom of partants) {
      this.scores.retirer(prenom);
      this.historique.retirer(prenom);
    }
    this.enregistrerPauses(enPause);
    this.enregistrerCouleurs(this.teintes());
  }

  deplacer(depuis: number, vers: number): void {
    this.appliquer(() => deplacerJoueur(this.etat(), depuis, vers));
  }

  /**
   * Tire au sort un joueur présent et fait tourner la tablée pour qu'il commence, sans changer
   * l'ordre où l'on est assis. Renvoie son prénom, ou null s'il y a moins de deux joueurs présents.
   */
  tirerQuiCommence(alea: () => number): string | null {
    const index = tirerQuiCommence(this.etat(), this.pauses(), alea);
    if (index === null) {
      return null;
    }
    const prenom = this.etat()[index];
    this.appliquer(() => fairePasserEnTete(this.etat(), index));
    return prenom;
  }

  private appliquer(operation: () => readonly string[]): CodeErreurJoueurs | null {
    try {
      const prenoms = operation();
      this.etat.set(prenoms);
      this.stockage.ecrire(CLE_JOUEURS, prenoms);
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurJoueurs) {
        return erreur.code;
      }
      throw erreur;
    }
  }

  /**
   * Accorde les couleurs à la liste : chacun garde la sienne, un nouveau venu reçoit la première
   * libre, un joueur parti libère la sienne. N'écrit que si quelque chose a changé.
   */
  private enregistrerCouleurs(couleurs: readonly CouleurDuJoueur[]): void {
    const accordees = accorderCouleurs(this.etat(), couleurs);
    const enregistrees = this.stockage.lire<readonly CouleurDuJoueur[] | null>(
      CLE_COULEURS_DES_JOUEURS,
      null,
      estListeDeCouleurs,
    );
    this.teintes.set(accordees);
    if (JSON.stringify(enregistrees) !== JSON.stringify(accordees)) {
      this.stockage.ecrire(CLE_COULEURS_DES_JOUEURS, accordees);
    }
  }

  /** Ne garde que les pauses de joueurs encore inscrits, dans l'ordre de la table. */
  private enregistrerPauses(pauses: readonly string[]): void {
    const connues = lirePauses(this.etat(), pauses);
    this.pauses.set(connues);
    this.stockage.ecrire(CLE_JOUEURS_EN_PAUSE, connues);
  }
}
