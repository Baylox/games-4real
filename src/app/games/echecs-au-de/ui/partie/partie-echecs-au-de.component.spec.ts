import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import { HORLOGE_MONOTONE } from '../../../../core/horloge-monotone.token';
import { motifDeVibration } from '../../../../core/preferences/vibrations';
import { sonDuMoment } from '../../../../core/son/sons';
import { VeilleService } from '../../../../core/veille/veille.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import { CLE_SONS } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import type { Son } from '../../../../core/son/sons';
import { ScoresService } from '../../../../core/scores/scores.service';
import { CLE_JOUEURS } from '../../../../core/joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_SESSION_ECHECS_AU_DE } from '../../session/cles';
import { configurationRetenue, lireReglages } from '../../session/reglages';
import { commencer, coupJoue, demarrerSession, lancerLeDe } from '../../session/session';
import type { SessionEchecsAuDe } from '../../session/types';
import { estSessionEchecsAuDe } from '../../session/validation';
import { DUREE_DU_ROULEMENT_EN_MS, motifDuLancer, sonDuLancer } from '../lancer-du-de';
import { SessionEchecsAuDeStore } from '../session-echecs-au-de.store';
import { PartieEchecsAuDeComponent } from './partie-echecs-au-de.component';

const MURALE = 1_700_000_000_000;
const MONOTONE = 1_000_000;
const MINUTE = 60_000;

/** Léa et Bruno avec la pendule : 5 minutes chacun, 2 secondes d'ajout. */
const AVEC_PENDULE = {
  prenoms: ['Léa', 'Bruno'],
  avecPendule: true,
  minutes: [5, 5],
  ajout: 2,
} as const;

/** Les hasards qui font tirer chaque pièce. */
const HASARD = { pion: 0, cavalier: 0.2, fou: 0.4, tour: 0.5, dame: 0.7, roi: 0.9 } as const;

interface Montage {
  readonly fixture: ComponentFixture<PartieEchecsAuDeComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  /** Fixe la prochaine valeur du hasard. */
  readonly tirer: (valeur: number) => void;
  readonly avancer: (millisecondes: number) => void;
  /** Laisse passer le temps, minuteries comprises : la pendule se redessine. */
  readonly attendre: (millisecondes: number) => Promise<void>;
  /** Les sons joués et les vibrations, dans l'ordre. */
  readonly sons: readonly Son[];
  readonly vibrations: readonly (readonly number[])[];
  /** Les appels au maintien de l'écran allumé. */
  readonly veille: readonly string[];
}

/** Sans session (`null`), l'écran reprend celle déjà enregistrée dans le stockage. */
async function monter(
  session: SessionEchecsAuDe | null = demarrerSession({ prenoms: ['Léa', 'Bruno'] }),
  stockage: Stockage = creerStockageEnMemoire(),
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_ECHECS_AU_DE, session);
  }
  let ecoule = 0;
  let hasard: number = HASARD.cavalier;
  const sons: Son[] = [];
  const vibrations: (readonly number[])[] = [];
  const veille: string[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: true, jouer: (son: Son) => sons.push(son) } },
      {
        provide: VibrationService,
        useValue: {
          disponible: true,
          vibrer: (motif: readonly number[]) => vibrations.push(motif),
        },
      },
      { provide: HORLOGE, useValue: () => MURALE + ecoule },
      { provide: HORLOGE_MONOTONE, useValue: () => MONOTONE + ecoule },
      {
        provide: VeilleService,
        useValue: {
          activer: () => veille.push('activer'),
          desactiver: () => veille.push('desactiver'),
        },
      },
      { provide: ALEA, useValue: () => hasard },
      SessionEchecsAuDeStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieEchecsAuDeComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    tirer: (valeur) => {
      hasard = valeur;
    },
    avancer: (millisecondes) => {
      ecoule += millisecondes;
    },
    attendre: async (millisecondes) => {
      for (let reste = millisecondes; reste > 0; reste -= 50) {
        const pas = Math.min(50, reste);
        ecoule += pas;
        vi.advanceTimersByTime(pas);
      }
      await fixture.whenStable();
    },
    sons,
    vibrations,
    veille,
  };
}

function element<T extends HTMLElement>(racine: HTMLElement, testId: string): T {
  const trouve = racine.querySelector<T>(`[data-testid="${testId}"]`);
  if (trouve === null) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return trouve;
}

const absent = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) === null;

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[ \t\r\n\u00a0]+/g, ' ').trim() ?? '';

const texte = (racine: HTMLElement, testId: string): string =>
  propre(element(racine, testId).textContent);

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement | undefined {
  return Array.from(racine.querySelectorAll('button')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
}

/**
 * Après « Fin de partie », les joueurs prennent le temps de lire l'écran de déclaration : un
 * toucher plus rapproché serait pris pour un double toucher et ignoré.
 */
function laisserLireLaDeclaration(montage: Montage, libelle: string): void {
  if (libelle === 'Fin de partie') {
    montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
  }
}

async function toucher(montage: Montage, libelle: string): Promise<void> {
  const cible = bouton(montage.racine, libelle);
  if (cible === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  cible.click();
  await montage.fixture.whenStable();
  laisserLireLaDeclaration(montage, libelle);
}

/**
 * Le joueur au trait lance le dé (`valeur` du hasard), puis joue la pièce une seconde après ;
 * l'adversaire prend le téléphone une seconde plus tard.
 */
async function jouerUnTour(montage: Montage, valeur: number): Promise<void> {
  montage.tirer(valeur);
  await toucher(montage, 'Lancer le dé');
  montage.avancer(1_000);
  await toucher(montage, 'Coup joué');
  montage.avancer(1_000);
}

function sessionEnregistree(stockage: Stockage): SessionEchecsAuDe | null {
  return stockage.lire<SessionEchecsAuDe | null>(
    CLE_SESSION_ECHECS_AU_DE,
    null,
    (valeur): valeur is SessionEchecsAuDe | null => valeur === null || estSessionEchecsAuDe(valeur),
  );
}

describe('PartieEchecsAuDeComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('le tour', () => {
    it('montre qui a le trait et sa couleur, et propose seulement « Lancer le dé » et « Fin de partie »', async () => {
      const { racine } = await monter();

      expect(texte(racine, 'trait')).toBe('À Léa de jouer');
      expect(texte(racine, 'camp-au-trait')).toBe('Blancs');
      expect(bouton(racine, 'Lancer le dé')).toBeDefined();
      expect(bouton(racine, 'Coup joué')).toBeUndefined();
      expect(bouton(racine, 'Relancer')).toBeUndefined();
      expect(bouton(racine, 'Fin de partie')).toBeDefined();
      expect(absent(racine, 'piece-tiree')).toBe(true);
    });

    it('au lancer, montre la pièce tirée en grand, l’annonce, et propose les boutons du tour', async () => {
      const montage = await monter();
      await toucher(montage, 'Lancer le dé');

      expect(texte(montage.racine, 'nom-piece')).toBe('Cavalier');
      expect(texte(montage.racine, 'symbole-piece')).toBe('♘\uFE0E');
      expect(element(montage.racine, 'symbole-piece').getAttribute('aria-hidden')).toBe('true');
      const annonce = element(montage.racine, 'annonce-piece');
      expect(annonce.getAttribute('aria-live')).toBe('polite');
      expect(propre(annonce.textContent)).toBe('Léa doit jouer un cavalier.');
      expect(bouton(montage.racine, 'Lancer le dé')).toBeUndefined();
      expect(bouton(montage.racine, 'Coup joué')).toBeDefined();
      expect(bouton(montage.racine, 'Relancer')).toBeDefined();
      expect(bouton(montage.racine, 'Je ne peux pas la jouer')).toBeUndefined();
      expect(bouton(montage.racine, 'Fin de partie')).toBeDefined();
    });

    it('« Coup joué » passe le trait à Bruno, avec les noirs et leur symbole', async () => {
      const montage = await monter();
      await jouerUnTour(montage, HASARD.cavalier);

      expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
      expect(texte(montage.racine, 'camp-au-trait')).toBe('Noirs');
      expect(texte(montage.racine, 'tours-joues')).toBe('1 tour joué');

      montage.tirer(HASARD.dame);
      await toucher(montage, 'Lancer le dé');
      expect(texte(montage.racine, 'symbole-piece')).toBe('♛\uFE0E');
    });

    it('« Coup joué » annonce le joueur suivant et son camp, et garde le focus sur « Lancer le dé »', async () => {
      const montage = await monter();
      expect(texte(montage.racine, 'annonce-piece')).toBe('');

      await jouerUnTour(montage, HASARD.cavalier);

      const annonce = element(montage.racine, 'annonce-piece');
      expect(annonce.getAttribute('aria-live')).toBe('polite');
      expect(propre(annonce.textContent)).toBe('À Bruno de jouer, les noirs.');
      expect(document.activeElement).toBe(bouton(montage.racine, 'Lancer le dé'));

      montage.tirer(HASARD.dame);
      await toucher(montage, 'Lancer le dé');
      expect(texte(montage.racine, 'annonce-piece')).toBe('Bruno doit jouer une dame.');
    });

    it('« Relancer » tire une autre pièce : Léa garde le trait, aucun tour n’est compté', async () => {
      const montage = await monter();
      montage.tirer(HASARD.tour);
      await toucher(montage, 'Lancer le dé');
      montage.avancer(1_000);
      montage.tirer(HASARD.roi);
      await toucher(montage, 'Relancer');

      expect(texte(montage.racine, 'trait')).toBe('À Léa de jouer');
      expect(texte(montage.racine, 'nom-piece')).toBe('Roi');
      expect(texte(montage.racine, 'symbole-piece')).toBe('♔\uFE0E');
      expect(texte(montage.racine, 'annonce-piece')).toBe('Léa doit jouer son roi.');
      expect(texte(montage.racine, 'tours-joues')).toBe('0 tour joué');
      expect(sessionEnregistree(montage.stockage)?.etape).toEqual({
        phase: 'tour',
        joueur: 0,
        piece: 'roi',
        lanceA: MURALE + 1_000,
        ecartees: ['tour'],
      });

      montage.avancer(1_000);
      await toucher(montage, 'Coup joué');
      expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
      expect(texte(montage.racine, 'tours-joues')).toBe('1 tour joué');
    });

    it('cinq pièces écartées : plus de « Relancer », la consigne dit que la partie est nulle', async () => {
      const montage = await monter();
      montage.tirer(HASARD.pion);
      await toucher(montage, 'Lancer le dé');
      for (let relance = 1; relance <= 4; relance += 1) {
        montage.avancer(1_000);
        montage.tirer(0);
        await toucher(montage, 'Relancer');
        expect(absent(montage.racine, 'consigne-sans-relance')).toBe(true);
      }
      expect(texte(montage.racine, 'nom-piece')).toBe('Dame');
      expect(bouton(montage.racine, 'Relancer')).toBeDefined();

      // Un clic ne déplace pas le focus dans jsdom : on le pose à la main sur « Relancer ».
      bouton(montage.racine, 'Relancer')?.focus();
      montage.avancer(1_000);
      await toucher(montage, 'Relancer');

      expect(texte(montage.racine, 'nom-piece')).toBe('Roi');
      expect(bouton(montage.racine, 'Relancer')).toBeUndefined();
      expect(document.activeElement).toBe(bouton(montage.racine, 'Coup joué'));
      expect(bouton(montage.racine, 'Fin de partie')).toBeDefined();
      expect(texte(montage.racine, 'consigne-sans-relance')).toBe(
        'Plus de relance. Si elle ne bouge pas non plus, la partie est nulle : touche « Fin de partie ».',
      );

      montage.avancer(1_000);
      await toucher(montage, 'Coup joué');
      expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
      expect(absent(montage.racine, 'consigne-sans-relance')).toBe(true);
    });

    it('« Lancer le dé » disparaît : le focus passe à « Coup joué »', async () => {
      const montage = await monter();
      bouton(montage.racine, 'Lancer le dé')?.focus();

      await toucher(montage, 'Lancer le dé');

      expect(document.activeElement).toBe(bouton(montage.racine, 'Coup joué'));
    });

    it('une relance qui laisse « Relancer » à l’écran lui garde le focus', async () => {
      const montage = await monter();
      montage.tirer(HASARD.tour);
      await toucher(montage, 'Lancer le dé');
      // Un clic ne déplace pas le focus dans jsdom : on le pose à la main sur « Relancer ».
      bouton(montage.racine, 'Relancer')?.focus();
      montage.avancer(1_000);
      montage.tirer(HASARD.roi);

      await toucher(montage, 'Relancer');

      expect(texte(montage.racine, 'nom-piece')).toBe('Roi');
      expect(bouton(montage.racine, 'Relancer')).toBeDefined();
      expect(document.activeElement).toBe(bouton(montage.racine, 'Relancer'));
    });

    it('un double toucher sur « Relancer » ne relance pas deux fois', async () => {
      const montage = await monter();
      montage.tirer(HASARD.tour);
      await toucher(montage, 'Lancer le dé');
      montage.avancer(1_000);
      montage.tirer(HASARD.roi);
      await toucher(montage, 'Relancer');
      montage.avancer(200);
      montage.tirer(HASARD.pion);
      await toucher(montage, 'Relancer');

      expect(texte(montage.racine, 'nom-piece')).toBe('Roi');
    });

    it('un double toucher ne fait pas sauter le tour', async () => {
      const montage = await monter();
      await toucher(montage, 'Lancer le dé');
      montage.avancer(200);
      await toucher(montage, 'Coup joué');

      expect(texte(montage.racine, 'trait')).toBe('À Léa de jouer');
      expect(texte(montage.racine, 'nom-piece')).toBe('Cavalier');
    });

    it('un double toucher sur « Coup joué » ne lance pas le dé de Bruno', async () => {
      const montage = await monter();
      await toucher(montage, 'Lancer le dé');
      montage.avancer(1_000);
      await toucher(montage, 'Coup joué');
      montage.avancer(200);
      await toucher(montage, 'Lancer le dé');

      expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
      expect(bouton(montage.racine, 'Lancer le dé')).toBeDefined();
      expect(bouton(montage.racine, 'Coup joué')).toBeUndefined();
      expect(sessionEnregistree(montage.stockage)?.etape).toMatchObject({ piece: null });
      expect(montage.sons).toHaveLength(1);
      expect(montage.vibrations).toHaveLength(1);
      expect(texte(montage.racine, 'annonce-piece')).toBe('À Bruno de jouer, les noirs.');

      montage.avancer(1_000);
      montage.tirer(HASARD.dame);
      await toucher(montage, 'Lancer le dé');
      expect(texte(montage.racine, 'nom-piece')).toBe('Dame');
    });

    it('garde la pièce tirée après un rechargement : elle ne se retire pas', async () => {
      const montage = await monter();
      await jouerUnTour(montage, HASARD.pion);
      montage.tirer(HASARD.fou);
      await toucher(montage, 'Lancer le dé');

      TestBed.resetTestingModule();
      const relue = await monter(null, montage.stockage);
      relue.tirer(HASARD.roi);

      expect(texte(relue.racine, 'trait')).toBe('À Bruno de jouer');
      expect(texte(relue.racine, 'nom-piece')).toBe('Fou');
      expect(texte(relue.racine, 'tours-joues')).toBe('1 tour joué');
      expect(bouton(relue.racine, 'Lancer le dé')).toBeUndefined();
    });
  });

  describe('le lancer, à l’œil, à l’oreille et au doigt', () => {
    /** Le navigateur dit si le joueur a demandé moins d'animations. */
    function preferer(mouvementReduit: boolean): void {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: (requete: string) => ({
          matches: requete === '(prefers-reduced-motion: reduce)' && mouvementReduit,
        }),
      });
    }

    afterEach(() => {
      Reflect.deleteProperty(window, 'matchMedia');
      vi.useRealTimers();
    });

    it('le dé roule un instant avant de montrer la pièce, puis l’annonce', async () => {
      preferer(false);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const montage = await monter();
      await toucher(montage, 'Lancer le dé');

      expect(absent(montage.racine, 'de-qui-roule')).toBe(false);
      expect(element(montage.racine, 'de-qui-roule').getAttribute('aria-hidden')).toBe('true');
      expect(absent(montage.racine, 'piece-tiree')).toBe(true);
      expect(texte(montage.racine, 'annonce-piece')).toBe('');

      vi.advanceTimersByTime(DUREE_DU_ROULEMENT_EN_MS);
      await montage.fixture.whenStable();

      expect(absent(montage.racine, 'de-qui-roule')).toBe(true);
      expect(texte(montage.racine, 'nom-piece')).toBe('Cavalier');
      expect(texte(montage.racine, 'annonce-piece')).toBe('Léa doit jouer un cavalier.');
    });

    it('le dé roule aussi à la relance', async () => {
      preferer(false);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const montage = await monter();
      await toucher(montage, 'Lancer le dé');
      vi.advanceTimersByTime(DUREE_DU_ROULEMENT_EN_MS);
      montage.avancer(1_000);
      montage.tirer(HASARD.roi);
      await toucher(montage, 'Relancer');

      expect(absent(montage.racine, 'de-qui-roule')).toBe(false);
      vi.advanceTimersByTime(DUREE_DU_ROULEMENT_EN_MS);
      await montage.fixture.whenStable();
      expect(texte(montage.racine, 'nom-piece')).toBe('Roi');
    });

    it('sans animation quand le joueur en demande moins : la pièce s’affiche aussitôt', async () => {
      preferer(true);
      const montage = await monter();
      await toucher(montage, 'Lancer le dé');

      expect(absent(montage.racine, 'de-qui-roule')).toBe(true);
      expect(texte(montage.racine, 'nom-piece')).toBe('Cavalier');
    });

    it('un roulement de dé et une vibration au lancer et à la relance, pas à un toucher ignoré', async () => {
      const montage = await monter();
      await toucher(montage, 'Lancer le dé');

      expect(montage.sons).toEqual([sonDuLancer(true)]);
      expect(montage.vibrations).toEqual([motifDuLancer(true)]);

      montage.avancer(200);
      await toucher(montage, 'Relancer');
      expect(montage.sons).toHaveLength(1);
      expect(montage.vibrations).toHaveLength(1);

      montage.avancer(1_000);
      await toucher(montage, 'Relancer');
      expect(montage.sons).toHaveLength(2);
      expect(montage.vibrations).toHaveLength(2);

      montage.avancer(1_000);
      await toucher(montage, 'Coup joué');
      expect(montage.sons).toHaveLength(2);
      expect(montage.vibrations).toHaveLength(2);
    });

    it('ni son ni vibration quand ils sont coupés dans les réglages', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_SONS, false);
      stockage.ecrire(CLE_VIBRATIONS, false);
      const montage = await monter(undefined, stockage);
      await toucher(montage, 'Lancer le dé');

      expect(texte(montage.racine, 'nom-piece')).toBe('Cavalier');
      expect(montage.sons).toEqual([]);
      expect(montage.vibrations).toEqual([]);
    });
  });

  describe('la fin de partie', () => {
    it('« Fin de partie » propose le vainqueur ou la nulle, et « Annuler » revient au tour', async () => {
      const montage = await monter();
      await toucher(montage, 'Fin de partie');

      // Il n'y a pas de mat à Échecs au dé : on gagne en prenant le roi, ou sur abandon.
      expect(texte(montage.racine, 'question-vainqueur')).toBe('Roi pris ou abandon : qui gagne ?');

      expect(bouton(montage.racine, 'Léa')).toBeDefined();
      expect(bouton(montage.racine, 'Bruno')).toBeDefined();
      expect(bouton(montage.racine, 'Nulle')).toBeDefined();
      expect(propre(montage.racine.textContent)).not.toContain('Les deux temps sont arrêtés');

      await toucher(montage, 'Annuler');
      expect(texte(montage.racine, 'trait')).toBe('À Léa de jouer');
    });

    it('« Annuler » ramène le focus sur « Fin de partie »', async () => {
      const montage = await monter();
      await toucher(montage, 'Fin de partie');
      bouton(montage.racine, 'Annuler')?.focus();

      await toucher(montage, 'Annuler');

      expect(document.activeElement).toBe(bouton(montage.racine, 'Fin de partie'));
    });

    it('victoire : le vainqueur, les tours joués, et 3 points gardés pour la soirée sans être affichés', async () => {
      const montage = await monter();
      await jouerUnTour(montage, HASARD.cavalier);
      await jouerUnTour(montage, HASARD.pion);
      await toucher(montage, 'Fin de partie');
      await toucher(montage, 'Bruno');

      expect(texte(montage.racine, 'titre-fin')).toBe('Bruno gagne');
      expect(texte(montage.racine, 'bilan-fin')).toBe('Roi pris ou abandon, sur l’échiquier.');
      expect(texte(montage.racine, 'tours-fin')).toBe('2 tours joués');
      expect(montage.racine.textContent).not.toMatch(/points|classement/);
      expect(bouton(montage.racine, 'Revanche')).toBeDefined();
      expect(bouton(montage.racine, 'Retour à l’accueil')).toBeDefined();
      const classement = TestBed.inject(ScoresService).classement();
      expect(classement.map(({ prenom, points }) => ({ prenom, points }))).toEqual([
        { prenom: 'Bruno', points: 3 },
        { prenom: 'Léa', points: 0 },
      ]);
      const historique = montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique).toHaveLength(1);
      expect(historique[0].jeu).toBe('echecs-au-de');
    });

    it('ne compte la victoire qu’une fois, même après des rechargements sur l’écran de fin', async () => {
      const montage = await monter();
      await toucher(montage, 'Fin de partie');
      await toucher(montage, 'Léa');
      const scores = [...TestBed.inject(ScoresService).scores()];

      for (let rechargement = 0; rechargement < 3; rechargement++) {
        TestBed.resetTestingModule();
        const { racine } = await monter(null, montage.stockage);
        expect(texte(racine, 'titre-fin')).toBe('Léa gagne');
        expect(TestBed.inject(ScoresService).scores()).toEqual(scores);
      }
      expect(montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toHaveLength(1);
    });

    it('nulle : personne ne marque', async () => {
      const montage = await monter();
      await toucher(montage, 'Fin de partie');
      await toucher(montage, 'Nulle');

      expect(texte(montage.racine, 'titre-fin')).toBe('Nulle');
      expect(texte(montage.racine, 'bilan-fin')).toBe('Personne ne gagne.');
      expect(texte(montage.racine, 'tours-fin')).toBe('0 tour joué');
      expect(
        TestBed.inject(ScoresService)
          .classement()
          .map(({ points }) => points),
      ).toEqual([0, 0]);
    });

    it('« Revanche » relance avec les couleurs inversées', async () => {
      const montage = await monter();
      await toucher(montage, 'Fin de partie');
      await toucher(montage, 'Nulle');
      await toucher(montage, 'Revanche');

      expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
      expect(texte(montage.racine, 'camp-au-trait')).toBe('Blancs');
      expect(sessionEnregistree(montage.stockage)?.configuration.prenoms).toEqual(['Bruno', 'Léa']);
    });

    it('« Revanche » est retenue pour « Rejouer », couleurs inversées', async () => {
      const montage = await monter();
      await toucher(montage, 'Fin de partie');
      await toucher(montage, 'Nulle');
      await toucher(montage, 'Revanche');

      expect(lireReglages(montage.stockage).prenoms).toEqual(['Bruno', 'Léa']);
      expect(configurationRetenue(montage.stockage, ['Léa', 'Bruno'])?.prenoms).toEqual([
        'Bruno',
        'Léa',
      ]);
    });

    it('« Retour à l’accueil » efface la partie', async () => {
      const montage = await monter();
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate');
      await toucher(montage, 'Fin de partie');
      await toucher(montage, 'Nulle');
      await toucher(montage, 'Retour à l’accueil');

      expect(sessionEnregistree(montage.stockage)).toBeNull();
      expect(naviguer).toHaveBeenCalledWith(['/']);
    });
  });

  describe('le pari de la table', () => {
    const TABLE = ['Bruno', 'Léa', 'Tom'];

    async function choisir(montage: Montage, libelle: string): Promise<void> {
      const cible = Array.from(montage.racine.querySelectorAll('label')).find(
        (candidat) => propre(candidat.textContent) === libelle,
      );
      cible?.click();
      await montage.fixture.whenStable();
    }

    /** La partie est finie ; « Revanche » relance Bruno, blancs, contre Léa, devant Tom. */
    async function revancheDevantTom(): Promise<Montage> {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, TABLE);
      const montage = await monter(demarrerSession({ prenoms: ['Léa', 'Bruno'] }), stockage);
      await toucher(montage, 'Fin de partie');
      await toucher(montage, 'Nulle');
      await toucher(montage, 'Revanche');
      return montage;
    }

    it('une partie enregistrée sans paris se joue et finit sans eux', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, TABLE);
      const { racine } = await monter(demarrerSession({ prenoms: ['Léa', 'Bruno'] }), stockage);
      expect(racine.querySelector('app-prise-de-paris')).toBeNull();
    });

    it('à la revanche, Tom parie avant le premier coup, et la fin dévoile son pari', async () => {
      const montage = await revancheDevantTom();
      const { racine, stockage } = montage;
      expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Tom');
      // Un toucher aussitôt l’écran apparu serait pris pour un double toucher.
      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucher(montage, 'C’est moi');
      for (const choix of ['Bruno', 'Léa (noirs)']) {
        await choisir(montage, choix);
      }
      await toucher(montage, 'C’est parié');
      expect(texte(racine, 'trait')).toBe('À Bruno de jouer');
      await toucher(montage, 'Fin de partie');
      await toucher(montage, 'Bruno');
      await toucher(montage, 'Léa (noirs)');
      expect(texte(racine, 'meilleur-flair')).toBe('Meilleur flair : Tom');
      expect(texte(racine, 'defi')).toBe('Tom peut défier Bruno.');
      expect(texte(racine, 'parieur')).toContain('2 paris justes');

      await toucher(montage, 'Retour à l’accueil');
      expect(stockage.lire('echecs-au-de:paris', null, (v): v is null => v !== null)).toBeNull();
    });
  });
});

describe('PartieEchecsAuDeComponent avec la pendule', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  /** Touche un bouton, puis laisse passer une seconde avant le geste suivant. */
  async function puis(montage: Montage, libelle: string): Promise<void> {
    await toucher(montage, libelle);
    await montage.attendre(1_000);
  }

  const temps = (montage: Montage): string[] => [
    texte(montage.racine, 'temps-blancs'),
    texte(montage.racine, 'temps-noirs'),
  ];

  it('sans la pendule, ni temps, ni « Commencer », ni « Pause », ni écran gardé allumé', async () => {
    const montage = await monter();

    expect(absent(montage.racine, 'pendule-blancs')).toBe(true);
    expect(bouton(montage.racine, 'Commencer')).toBeUndefined();
    expect(bouton(montage.racine, 'Lancer le dé')).toBeDefined();
    await jouerUnTour(montage, HASARD.cavalier);
    expect(bouton(montage.racine, 'Pause')).toBeUndefined();
    expect(montage.veille).not.toContain('activer');
  });

  it('attend « Commencer » : le temps de chacun, les blancs au trait, pas encore de dé', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));

    expect(temps(montage)).toEqual(['5:00', '5:00']);
    expect(texte(montage.racine, 'trait')).toBe('À Léa de jouer');
    expect(texte(montage.racine, 'consigne-pendule')).toBe(
      'Léa a les blancs. Touche « Commencer » pour lancer son temps.',
    );
    expect(bouton(montage.racine, 'Commencer')).toBeDefined();
    expect(bouton(montage.racine, 'Lancer le dé')).toBeUndefined();
    expect(bouton(montage.racine, 'Fin de partie')).toBeDefined();
    expect(montage.veille).toContain('activer');

    await montage.attendre(5_000);
    expect(temps(montage)).toEqual(['5:00', '5:00']);
  });

  it('le temps des blancs coule dès « Commencer », pendant le lancer et les relances ; « Coup joué » le passe à Bruno avec l’ajout', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));
    await puis(montage, 'Commencer');
    expect(element(montage.racine, 'pendule-blancs').dataset['auTrait']).toBe('true');
    expect(temps(montage)).toEqual(['4:59', '5:00']);

    montage.tirer(HASARD.tour);
    await puis(montage, 'Lancer le dé');
    await puis(montage, 'Relancer');
    expect(texte(montage.racine, 'nom-piece')).not.toBe('Tour');
    expect(temps(montage)).toEqual(['4:57', '5:00']);

    await puis(montage, 'Coup joué');
    expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
    expect(element(montage.racine, 'pendule-noirs').dataset['auTrait']).toBe('true');
    // 3 secondes jouées, 2 secondes d'ajout ; Bruno a déjà une seconde de moins.
    expect(temps(montage)).toEqual(['4:59', '4:59']);
    await montage.attendre(10_000);
    expect(temps(montage)).toEqual(['4:59', '4:49']);
  });

  it('« Pause » gèle les deux temps et garde la pièce tirée ; « Reprendre » relance le même tour', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));
    await puis(montage, 'Commencer');
    montage.tirer(HASARD.cavalier);
    await puis(montage, 'Lancer le dé');
    await puis(montage, 'Pause');

    expect(texte(montage.racine, 'consigne-pendule')).toBe('Pause : les deux temps sont arrêtés.');
    expect(texte(montage.racine, 'nom-piece')).toBe('Cavalier');
    expect(bouton(montage.racine, 'Coup joué')).toBeUndefined();
    expect(bouton(montage.racine, 'Relancer')).toBeUndefined();
    const gele = temps(montage);
    await montage.attendre(30_000);
    expect(temps(montage)).toEqual(gele);
    expect(gele).toEqual(['4:58', '5:00']);

    await puis(montage, 'Reprendre');
    expect(absent(montage.racine, 'consigne-pendule')).toBe(true);
    expect(texte(montage.racine, 'nom-piece')).toBe('Cavalier');
    expect(temps(montage)).toEqual(['4:57', '5:00']);
    await puis(montage, 'Coup joué');
    expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
  });

  it('un double toucher sur « Commencer » ne lance pas le dé', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));
    await toucher(montage, 'Commencer');
    montage.avancer(100);
    await toucher(montage, 'Lancer le dé');

    expect(absent(montage.racine, 'piece-tiree')).toBe(true);
    expect(bouton(montage.racine, 'Lancer le dé')).toBeDefined();
  });

  it('les dix dernières secondes : le temps passe en alerte, s’annonce, et bipe chaque seconde', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));
    await puis(montage, 'Commencer');
    await montage.attendre(5 * MINUTE - 1_000 - 10_500);
    expect(element(montage.racine, 'pendule-blancs').dataset['alerte']).toBe('false');
    expect(montage.sons).toEqual([]);

    await montage.attendre(1_000);
    expect(element(montage.racine, 'pendule-blancs').dataset['alerte']).toBe('true');
    expect(texte(montage.racine, 'annonce-pendule')).toBe('Léa, moins de 10 secondes.');
    await montage.attendre(2_000);
    const bip = sonDuMoment('bip', true);
    expect(montage.sons.filter((son) => son === bip).length).toBe(3);
  });

  it('l’alerte s’annonce à nouveau à chaque tour de Léa, une seule fois par tour', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));
    await puis(montage, 'Commencer');
    await montage.attendre(5 * MINUTE - 1_000 - 8_500);
    expect(texte(montage.racine, 'annonce-pendule')).toBe('Léa, moins de 10 secondes.');

    montage.tirer(HASARD.cavalier);
    await puis(montage, 'Lancer le dé');
    await puis(montage, 'Coup joué');
    expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
    expect(texte(montage.racine, 'annonce-pendule')).toBe('');

    await puis(montage, 'Lancer le dé');
    await puis(montage, 'Coup joué');
    expect(texte(montage.racine, 'trait')).toBe('À Léa de jouer');
    expect(element(montage.racine, 'pendule-blancs').dataset['alerte']).toBe('true');
    expect(texte(montage.racine, 'annonce-pendule')).toBe('Léa, moins de 10 secondes.');

    const annonce = element(montage.racine, 'annonce-pendule');
    const changements: string[] = [];
    const observateur = new MutationObserver(() => changements.push(propre(annonce.textContent)));
    observateur.observe(annonce, { childList: true, characterData: true, subtree: true });
    await puis(montage, 'Lancer le dé');
    await puis(montage, 'Pause');
    await puis(montage, 'Reprendre');
    observateur.disconnect();
    expect(changements).toEqual([]);
  });

  it('le temps tombé : Bruno gagne au temps, sans rien déclarer, et marque une seule fois', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));
    await puis(montage, 'Commencer');
    await montage.attendre(5 * MINUTE);

    expect(texte(montage.racine, 'titre-fin')).toBe('Bruno gagne au temps');
    expect(texte(montage.racine, 'bilan-fin')).toBe('Le temps de Léa est tombé à zéro.');
    expect(
      Array.from(montage.racine.querySelectorAll('[data-testid="temps-fin"]')).map((noeud) =>
        propre(noeud.textContent),
      ),
    ).toEqual(['Temps restant : 0,0', 'Temps restant : 5:00']);
    expect(montage.vibrations).toEqual([motifDeVibration('chute', true)]);
    const scores = TestBed.inject(ScoresService)
      .classement()
      .map(({ prenom, points }) => ({ prenom, points }));
    expect(scores).toEqual([
      { prenom: 'Bruno', points: 3 },
      { prenom: 'Léa', points: 0 },
    ]);

    TestBed.resetTestingModule();
    const relue = await monter(null, montage.stockage);
    expect(texte(relue.racine, 'titre-fin')).toBe('Bruno gagne au temps');
    expect(montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toHaveLength(1);
  });

  it('« Fin de partie » arrête d’abord les temps ; « Annuler » revient en pause', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));
    await puis(montage, 'Commencer');
    await toucher(montage, 'Fin de partie');

    expect(sessionEnregistree(montage.stockage)?.etape.phase).toBe('pause');
    expect(propre(montage.racine.textContent)).toContain('Les deux temps sont arrêtés.');
    await puis(montage, 'Annuler');
    expect(bouton(montage.racine, 'Reprendre')).toBeDefined();
  });

  it('se met en pause quand on quitte l’écran en plein tour', async () => {
    const montage = await monter(demarrerSession(AVEC_PENDULE));
    await puis(montage, 'Commencer');
    await montage.attendre(3_000);

    montage.fixture.destroy();

    const session = sessionEnregistree(montage.stockage);
    expect(session?.etape.phase).toBe('pause');
    expect(session?.restants?.[0]).toBe(5 * MINUTE - 4_000);
    expect(montage.veille.at(-1)).toBe('desactiver');
  });

  it('après un rechargement, décompte le temps écoulé et reprend en pause, avec la pièce tirée', async () => {
    const depart = commencer(demarrerSession(AVEC_PENDULE), {
      murale: MURALE - 70_000,
      monotone: 0,
    });
    const tiree = lancerLeDe(depart, () => HASARD.dame, {
      murale: MURALE - 60_000,
      monotone: 10_000,
    });
    const montage = await monter(tiree);

    expect(texte(montage.racine, 'consigne-pendule')).toMatch(/La page a été rechargée/);
    expect(texte(montage.racine, 'nom-piece')).toBe('Dame');
    expect(temps(montage)).toEqual(['3:50', '5:00']);
    expect(bouton(montage.racine, 'Reprendre')).toBeDefined();
  });

  it('« Revanche » : couleurs inversées, chacun garde son temps, la pendule attend « Commencer »', async () => {
    const auTourDeBruno = coupJoue(
      lancerLeDe(
        commencer(demarrerSession({ ...AVEC_PENDULE, minutes: [10, 3] }), {
          murale: MURALE,
          monotone: MONOTONE,
        }),
        () => HASARD.pion,
        { murale: MURALE, monotone: MONOTONE },
      ),
      { murale: MURALE + 1_000, monotone: MONOTONE + 1_000 },
    );
    const montage = await monter(auTourDeBruno);
    await puis(montage, 'Reprendre');
    await toucher(montage, 'Fin de partie');
    await toucher(montage, 'Nulle');
    await puis(montage, 'Revanche');

    expect(texte(montage.racine, 'trait')).toBe('À Bruno de jouer');
    expect(temps(montage)).toEqual(['3:00', '10:00']);
    expect(bouton(montage.racine, 'Commencer')).toBeDefined();
  });
});
