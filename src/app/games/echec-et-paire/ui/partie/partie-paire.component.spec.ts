import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import { HORLOGE_MONOTONE } from '../../../../core/horloge-monotone.token';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import {
  CLE_MODE_AFFICHAGE_MOT,
  DELAI_MASQUAGE_MS,
} from '../../../../core/preferences/affichage-mot';
import { CLE_SONS } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS, motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type Son } from '../../../../core/son/sons';
import { CLE_JOUEURS } from '../../../../core/joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import type { Configuration, Piece } from '../../domaine/types';
import { CLE_SESSION_PAIRE } from '../../session/cles';
import { lireReglages } from '../../session/reglages';
import { commencer, demarrerSession, paireVue, prendreEnMain } from '../../session/session';
import type { SessionPaire } from '../../session/types';
import { estSessionPaire } from '../../session/validation';
import { SessionPaireStore } from '../session-paire.store';
import { PartiePaireComponent } from './partie-paire.component';

/** L'heure murale et l'horloge monotone au montage de l'écran. */
const MURALE = 1_700_000_000_000;
const MONOTONE = 1_000_000;
const MINUTE = 60_000;

/** L'exemple des règles : Léa a les blancs, Bruno les noirs, sans limite de temps. */
const EXEMPLE: Configuration = {
  prenoms: ['Léa', 'Bruno'],
  avecPendule: false,
  minutes: [15, 5],
  ajout: 0,
};

const AVEC_PENDULE: Configuration = { ...EXEMPLE, avecPendule: true };

/** Un tirage qui donne ces paires, aux blancs puis aux noirs, et ainsi de suite. */
function aleaDesPaires(...paires: readonly Piece[]): () => number {
  const position: Record<Piece, number> = { tour: 0.1, fou: 0.5, cavalier: 0.9 };
  let rang = 0;
  return () => position[paires[rang++ % paires.length]];
}

/** Léa a les tours, Bruno les fous. */
const auDebut = (configuration: Configuration = EXEMPLE): SessionPaire =>
  demarrerSession(configuration, aleaDesPaires('tour', 'fou'));

/** Les deux paires découvertes : la pendule attend « Commencer ». */
const prete = (configuration: Configuration = EXEMPLE): SessionPaire =>
  paireVue(prendreEnMain(paireVue(prendreEnMain(auDebut(configuration)))));

interface Montage {
  readonly fixture: ComponentFixture<PartiePaireComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly vibrations: readonly (readonly number[])[];
  readonly veille: readonly string[];
  /** Fait passer le temps, horloges et minuteries ensemble. */
  readonly attendre: (millisecondes: number) => Promise<void>;
  /** Fait passer le temps sans qu'aucune minuterie parte. */
  readonly avancerLHorloge: (millisecondes: number) => void;
}

/**
 * Sans session (`null`), l'écran reprend celle déjà enregistrée dans le stockage donné : comme
 * après un rechargement de la page.
 */
async function monter(
  session: SessionPaire | null,
  stockage: Stockage = creerStockageEnMemoire(),
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_PAIRE, session);
  }
  stockage.ecrire(CLE_SONS, true);
  stockage.ecrire(CLE_VIBRATIONS, true);
  let ecoule = 0;
  const sons: Son[] = [];
  const vibrations: (readonly number[])[] = [];
  const veille: string[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: HORLOGE, useValue: () => MURALE + ecoule },
      { provide: HORLOGE_MONOTONE, useValue: () => MONOTONE + ecoule },
      // La revanche donne les cavaliers à chacun.
      { provide: ALEA, useValue: aleaDesPaires('cavalier') },
      {
        provide: SonService,
        useValue: { disponible: true, jouer: (son: Son) => void sons.push(son) },
      },
      {
        provide: VibrationService,
        useValue: { disponible: true, vibrer: (motif: number[]) => void vibrations.push(motif) },
      },
      {
        provide: VeilleService,
        useValue: {
          activer: () => void veille.push('activer'),
          desactiver: () => void veille.push('desactiver'),
        },
      },
      SessionPaireStore,
    ],
  });
  const fixture = TestBed.createComponent(PartiePaireComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    sons,
    vibrations,
    veille,
    attendre: async (millisecondes) => {
      for (let reste = millisecondes; reste > 0; reste -= 50) {
        const pas = Math.min(50, reste);
        ecoule += pas;
        vi.advanceTimersByTime(pas);
      }
      await fixture.whenStable();
    },
    avancerLHorloge: (millisecondes) => {
      ecoule += millisecondes;
    },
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

/** La zone des prises et des accusations, lue par les lecteurs d'écran (pas celle de la pendule). */
const ZONE_DES_PRISES = '[role="status"]:not([data-testid="annonce-pendule"])';

const texte = (racine: HTMLElement, testId: string): string =>
  propre(element(racine, testId).textContent);

/** Les textes d'un élément, morceau par morceau, séparés d'une espace comme à l'écran. */
function lu(element: Element): string {
  const morceaux: string[] = [];
  const parcours = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
    const morceau = propre(noeud.textContent);
    if (morceau !== '') {
      morceaux.push(morceau);
    }
  }
  return morceaux.join(' ');
}

function boutons(racine: HTMLElement, libelle: string): HTMLButtonElement[] {
  return Array.from(racine.querySelectorAll('button')).filter(
    (candidat) => propre(candidat.textContent) === libelle,
  );
}

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const [trouve] = boutons(racine, libelle);
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

const titre = (racine: HTMLElement): string => propre(racine.querySelector('h1')?.textContent);

/**
 * Après « Fin de partie », les joueurs prennent le temps de lire l'écran de déclaration : un
 * toucher plus rapproché serait pris pour un double toucher et ignoré.
 */
function laisserLireLaDeclaration(montage: Montage, libelle: string): void {
  if (libelle === 'Fin de partie') {
    montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
  }
}

async function toucherLeBouton(montage: Montage, libelle: string): Promise<void> {
  bouton(montage.racine, libelle).click();
  await montage.fixture.whenStable();
  laisserLireLaDeclaration(montage, libelle);
}

/** « C’est moi », touché le temps de prendre le téléphone, après le délai anti double toucher. */
async function prendreLeTelephone(montage: Montage): Promise<void> {
  await montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
  await toucherLeBouton(montage, 'C’est moi');
}

async function toucherLaMoitie(montage: Montage, camp: 'blancs' | 'noirs'): Promise<void> {
  element(montage.racine, `moitie-${camp}`).click();
  await montage.fixture.whenStable();
}

async function declencher(montage: Montage, cible: HTMLElement, type: string): Promise<void> {
  cible.dispatchEvent(new Event(type, { bubbles: true }));
  await montage.fixture.whenStable();
}

/** « J’ai pris… », puis la pièce. */
async function prendre(montage: Montage, piece: 'Tour' | 'Fou' | 'Cavalier'): Promise<void> {
  await toucherLeBouton(montage, 'J’ai pris…');
  await toucherLeBouton(montage, piece);
}

/** « J’accuse », puis la paire. */
async function accuser(
  montage: Montage,
  paire: 'Les tours' | 'Les fous' | 'Les cavaliers',
): Promise<void> {
  const [accuse] = Array.from(montage.racine.querySelectorAll('button')).filter((candidat) =>
    propre(candidat.textContent).startsWith('J’accuse'),
  );
  accuse.click();
  await montage.fixture.whenStable();
  await toucherLeBouton(montage, paire);
}

function sessionEnregistree(stockage: Stockage): SessionPaire {
  const session = stockage.lire<SessionPaire | null>(
    CLE_SESSION_PAIRE,
    null,
    (valeur): valeur is SessionPaire | null => valeur === null || estSessionPaire(valeur),
  );
  if (session === null) {
    throw new Error('Aucune session enregistrée');
  }
  return session;
}

const PAIRES = /tours|fous|cavaliers/i;

describe('PartiePaireComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  describe('la découverte des paires', () => {
    it('passe le téléphone à Léa, puis ne montre sa paire que tant qu’on appuie', async () => {
      const montage = await monter(auDebut());
      expect(titre(montage.racine)).toBe('Passe le téléphone à Léa');
      expect(propre(montage.racine.textContent)).not.toMatch(PAIRES);

      await prendreLeTelephone(montage);
      expect(titre(montage.racine)).toBe('Léa, ta paire secrète');
      expect(absent(montage.racine, 'paire-secrete')).toBe(true);
      expect(bouton(montage.racine, 'J’ai vu ma paire').disabled).toBe(true);

      const appui = element(montage.racine, 'bouton-mot');
      expect(propre(appui.textContent)).toBe('Maintiens ici pour voir ta paire');
      await declencher(montage, appui, 'pointerdown');
      expect(texte(montage.racine, 'paire-secrete')).toBe('Les tours');
      expect(propre(appui.textContent)).toBe('Relâche pour cacher ta paire');

      await declencher(montage, appui, 'pointerup');
      expect(absent(montage.racine, 'paire-secrete')).toBe(true);
      // Un simple toucher ne la montre pas : il faut garder le doigt appuyé.
      appui.click();
      await montage.fixture.whenStable();
      expect(absent(montage.racine, 'paire-secrete')).toBe(true);

      await toucherLeBouton(montage, 'J’ai vu ma paire');
      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(propre(montage.racine.textContent)).not.toMatch(PAIRES);
    });

    it('cache la paire quand la page passe en arrière-plan, le doigt encore posé', async () => {
      const montage = await monter(auDebut());
      await prendreLeTelephone(montage);
      const appui = element(montage.racine, 'bouton-mot');
      await declencher(montage, appui, 'pointerdown');
      expect(texte(montage.racine, 'paire-secrete')).toBe('Les tours');

      document.dispatchEvent(new Event('visibilitychange'));
      await montage.fixture.whenStable();
      expect(absent(montage.racine, 'paire-secrete')).toBe(true);
    });

    for (const geste of ['pointercancel', 'pointerleave']) {
      it(`cache la paire quand le doigt glisse ou que le geste est annulé (${geste})`, async () => {
        const montage = await monter(auDebut());
        await prendreLeTelephone(montage);
        const appui = element(montage.racine, 'bouton-mot');
        await declencher(montage, appui, 'pointerdown');
        expect(texte(montage.racine, 'paire-secrete')).toBe('Les tours');

        await declencher(montage, appui, geste);
        expect(absent(montage.racine, 'paire-secrete')).toBe(true);
      });
    }

    it('au clavier, montre la paire tant qu’Espace est enfoncé', async () => {
      const montage = await monter(auDebut());
      await prendreLeTelephone(montage);
      const appui = element(montage.racine, 'bouton-mot');

      appui.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      await montage.fixture.whenStable();
      expect(texte(montage.racine, 'paire-secrete')).toBe('Les tours');

      appui.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      await montage.fixture.whenStable();
      expect(absent(montage.racine, 'paire-secrete')).toBe(true);
    });

    describe('avec l’affichage du mot réglé sur « toucher »', () => {
      async function enMainEnModeToucher(): Promise<Montage> {
        const stockage = creerStockageEnMemoire();
        stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, 'toucher');
        const montage = await monter(auDebut(), stockage);
        await prendreLeTelephone(montage);
        return montage;
      }

      it('un toucher montre la paire, un second la cache', async () => {
        const montage = await enMainEnModeToucher();
        const appui = element(montage.racine, 'bouton-mot');
        expect(propre(appui.textContent)).toBe('Touche ici pour voir ta paire');
        expect(bouton(montage.racine, 'J’ai vu ma paire').disabled).toBe(true);

        appui.click();
        await montage.fixture.whenStable();
        expect(texte(montage.racine, 'paire-secrete')).toBe('Les tours');
        expect(propre(appui.textContent)).toBe('Touche pour cacher ta paire');
        expect(appui.getAttribute('aria-pressed')).toBe('true');
        expect(bouton(montage.racine, 'J’ai vu ma paire').disabled).toBe(false);

        appui.click();
        await montage.fixture.whenStable();
        expect(absent(montage.racine, 'paire-secrete')).toBe(true);
        expect(propre(appui.textContent)).toBe('Touche ici pour voir ta paire');
      });

      it('le doigt relevé ou qui glisse ne cache pas la paire', async () => {
        const montage = await enMainEnModeToucher();
        const appui = element(montage.racine, 'bouton-mot');
        await declencher(montage, appui, 'pointerdown');
        expect(absent(montage.racine, 'paire-secrete')).toBe(true);
        appui.click();
        await montage.fixture.whenStable();
        await declencher(montage, appui, 'pointerup');
        await declencher(montage, appui, 'pointerleave');
        expect(texte(montage.racine, 'paire-secrete')).toBe('Les tours');
      });

      it('cache la paire de lui-même au bout de 30 secondes', async () => {
        const montage = await enMainEnModeToucher();
        // Le rendu attend lui aussi des minuteries : on le force à chaque étape.
        vi.useFakeTimers({
          toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'],
        });
        const appui = element(montage.racine, 'bouton-mot');
        appui.click();
        montage.fixture.detectChanges();
        expect(texte(montage.racine, 'paire-secrete')).toBe('Les tours');

        vi.advanceTimersByTime(DELAI_MASQUAGE_MS - 1);
        montage.fixture.detectChanges();
        expect(texte(montage.racine, 'paire-secrete')).toBe('Les tours');
        vi.advanceTimersByTime(1);
        montage.fixture.detectChanges();
        expect(absent(montage.racine, 'paire-secrete')).toBe(true);
      });

      it('cache la paire quand la page passe en arrière-plan', async () => {
        const montage = await enMainEnModeToucher();
        const appui = element(montage.racine, 'bouton-mot');
        appui.click();
        await montage.fixture.whenStable();

        document.dispatchEvent(new Event('visibilitychange'));
        await montage.fixture.whenStable();
        expect(absent(montage.racine, 'paire-secrete')).toBe(true);
      });

      it('cache la paire quand le téléphone change de mains, paire encore affichée', async () => {
        const montage = await enMainEnModeToucher();
        element(montage.racine, 'bouton-mot').click();
        await montage.fixture.whenStable();

        await toucherLeBouton(montage, 'J’ai vu ma paire');
        await prendreLeTelephone(montage);
        expect(titre(montage.racine)).toBe('Bruno, ta paire secrète');
        expect(absent(montage.racine, 'paire-secrete')).toBe(true);
        expect(propre(element(montage.racine, 'bouton-mot').textContent)).toBe(
          'Touche ici pour voir ta paire',
        );
      });
    });

    describe('le double toucher', () => {
      it('un double toucher sur « J’ai vu ma paire » laisse le téléphone passer à Bruno', async () => {
        const montage = await monter(auDebut());
        await prendreLeTelephone(montage);
        const appui = element(montage.racine, 'bouton-mot');
        await declencher(montage, appui, 'pointerdown');
        await declencher(montage, appui, 'pointerup');

        await toucherLeBouton(montage, 'J’ai vu ma paire');
        await toucherLeBouton(montage, 'C’est moi');
        expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
        expect(absent(montage.racine, 'bouton-mot')).toBe(true);
      });

      it('ignore « C’est moi » jusqu’au bout du délai, puis ouvre la lecture', async () => {
        const montage = await monter(paireVue(prendreEnMain(auDebut())));
        await montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS - 50);
        await toucherLeBouton(montage, 'C’est moi');
        expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');

        await montage.attendre(50);
        await toucherLeBouton(montage, 'C’est moi');
        expect(titre(montage.racine)).toBe('Bruno, ta paire secrète');
      });
    });

    it('après Bruno, la pendule attend « Commencer », sans rien dire des paires', async () => {
      const montage = await monter(paireVue(prendreEnMain(auDebut())));
      await prendreLeTelephone(montage);
      const appui = element(montage.racine, 'bouton-mot');
      await declencher(montage, appui, 'pointerdown');
      expect(texte(montage.racine, 'paire-secrete')).toBe('Les fous');
      await declencher(montage, appui, 'pointerup');
      await toucherLeBouton(montage, 'J’ai vu ma paire');

      expect(boutons(montage.racine, 'Commencer')).toHaveLength(1);
      expect(texte(montage.racine, 'etat-paire-blancs')).toBe('Paire secrète');
      expect(texte(montage.racine, 'etat-paire-noirs')).toBe('Paire secrète');
      expect(propre(montage.racine.textContent)).not.toMatch(PAIRES);
    });
  });

  describe('sans limite de temps', () => {
    it('ne montre ni temps ni pause, et chacun touche sa moitié pour finir son tour', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');

      expect(absent(montage.racine, 'temps-blancs')).toBe(true);
      expect(absent(montage.racine, 'temps-noirs')).toBe(true);
      expect(boutons(montage.racine, 'Pause')).toHaveLength(0);

      await toucherLaMoitie(montage, 'blancs');
      await toucherLaMoitie(montage, 'blancs');
      expect(element(montage.racine, 'moitie-noirs').dataset['auTrait']).toBe('true');
    });

    it('dit aux lecteurs d’écran à qui c’est de jouer', async () => {
      const montage = await monter(prete());
      const annonce = (camp: 'blancs' | 'noirs'): string | null =>
        propre(
          element(montage.racine, `moitie-${camp}`).querySelector(
            '[data-testid="annonce-au-trait"]',
          )?.textContent,
        ) || null;
      expect(annonce('blancs')).toBeNull();

      await toucherLeBouton(montage, 'Commencer');
      expect(annonce('blancs')).toBe(', à toi de jouer');
      expect(annonce('noirs')).toBeNull();

      await toucherLaMoitie(montage, 'blancs');
      expect(annonce('blancs')).toBeNull();
      expect(annonce('noirs')).toBe(', à toi de jouer');
    });

    it('ne propose « J’ai pris… » et « J’accuse » que sur la moitié du joueur au trait', async () => {
      const montage = await monter(prete());
      expect(boutons(montage.racine, 'J’ai pris…')).toHaveLength(0);
      await toucherLeBouton(montage, 'Commencer');

      const blancs = element(montage.racine, 'cote-blancs');
      const noirs = element(montage.racine, 'cote-noirs');
      expect(boutons(blancs, 'J’ai pris…')).toHaveLength(1);
      expect(boutons(blancs, 'J’accuse (1)')).toHaveLength(1);
      expect(boutons(noirs, 'J’ai pris…')).toHaveLength(0);
      expect(element(montage.racine, 'complement-noirs').contains(noirs)).toBe(true);
      expect(element(montage.racine, 'complement-noirs').dataset['retournee']).toBe('true');

      await toucherLaMoitie(montage, 'blancs');
      expect(boutons(element(montage.racine, 'cote-blancs'), 'J’ai pris…')).toHaveLength(0);
      expect(boutons(element(montage.racine, 'cote-noirs'), 'J’ai pris…')).toHaveLength(1);
    });
  });

  describe('les prises et les accusations', () => {
    it('« Manqué, Léa » sur les deux moitiés, sans son', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await prendre(montage, 'Cavalier');

      expect(texte(montage.racine, 'annonce-blancs')).toBe('Manqué, Léa');
      expect(texte(montage.racine, 'annonce-noirs')).toBe('Manqué, Léa');
      expect(montage.sons).toEqual([]);
    });

    it('une seule zone d’annonces pour les prises, une pour la pendule, là et vides avant toute annonce', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');

      const zones = Array.from(montage.racine.querySelectorAll('[role="status"]'));
      expect(zones.map((zone) => zone.getAttribute('data-testid'))).toEqual([
        'annonce-blancs',
        'annonce-pendule',
      ]);
      expect(zones.map((zone) => propre(zone.textContent))).toEqual(['', '']);
    });

    it('la pendule annonce le trait, la zone des prises les prises : jamais le même texte', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      const prises = element(montage.racine, 'annonce-blancs');
      const pendule = element(montage.racine, 'annonce-pendule');

      await prendre(montage, 'Cavalier');
      expect(propre(prises.textContent)).toBe('Manqué, Léa');
      expect(propre(pendule.textContent)).toBe('');

      await toucherLaMoitie(montage, 'blancs');
      expect(propre(prises.textContent)).toBe('Manqué, Léa');
      expect(propre(pendule.textContent)).toBe('À Bruno de jouer.');
    });

    it('la zone d’annonces reste la même et change de texte à chaque prise ratée', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      const zone = montage.racine.querySelector(ZONE_DES_PRISES);

      await prendre(montage, 'Cavalier');
      expect(montage.racine.querySelector(ZONE_DES_PRISES)).toBe(zone);
      const premiere = propre(zone?.textContent);
      expect(premiere).toBe('Manqué, Léa');

      await toucherLaMoitie(montage, 'blancs');
      await prendre(montage, 'Cavalier');
      expect(montage.racine.querySelector(ZONE_DES_PRISES)).toBe(zone);
      expect(propre(zone?.textContent)).toBe('Manqué, Bruno');
      expect(propre(zone?.textContent)).not.toBe(premiere);

      // L'annonce de Bruno reste pendant le tour de Léa, puis s'efface quand le trait lui revient :
      // la zone reste là, vide.
      await toucherLaMoitie(montage, 'noirs');
      expect(propre(zone?.textContent)).toBe('Manqué, Bruno');
      await toucherLaMoitie(montage, 'blancs');
      expect(montage.racine.querySelector(ZONE_DES_PRISES)).toBe(zone);
      expect(propre(zone?.textContent)).toBe('');
    });

    it('« Annuler » referme le choix sans rien déclarer', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await toucherLeBouton(montage, 'J’ai pris…');
      await toucherLeBouton(montage, 'Annuler');

      expect(boutons(montage.racine, 'J’ai pris…')).toHaveLength(1);
      expect(sessionEnregistree(montage.stockage).duel.prises[0]).toEqual({
        tour: 0,
        fou: 0,
        cavalier: 0,
      });
    });

    it('grise « J’ai pris… » et « J’accuse » après la prise du tour, puis une troisième prise du même type', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await prendre(montage, 'Cavalier');
      expect(bouton(montage.racine, 'J’ai pris…').disabled).toBe(true);
      // Une prise ou une accusation par tour, pas les deux.
      expect(bouton(montage.racine, 'J’accuse (1)').disabled).toBe(true);

      await toucherLaMoitie(montage, 'blancs');
      await toucherLaMoitie(montage, 'noirs');
      await prendre(montage, 'Cavalier');
      await toucherLaMoitie(montage, 'blancs');
      await toucherLaMoitie(montage, 'noirs');
      await toucherLeBouton(montage, 'J’ai pris…');

      expect(bouton(montage.racine, 'Cavalier').disabled).toBe(true);
      expect(bouton(montage.racine, 'Tour').disabled).toBe(false);
    });

    it('accusation juste : « Accusation juste », la paire de Bruno est fragile, « J’accuse » est grisé', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await accuser(montage, 'Les fous');

      expect(texte(montage.racine, 'annonce-noirs')).toBe(
        'Accusation juste : la paire de Bruno est fragile',
      );
      expect(texte(montage.racine, 'etat-paire-noirs')).toBe('Paire fragile');
      expect(texte(montage.racine, 'etat-paire-blancs')).toBe('Paire secrète');
      expect(bouton(montage.racine, 'J’accuse (0)').disabled).toBe(true);
      expect(montage.sons).toEqual([sonDuMoment('elimination', true)]);
      expect(montage.vibrations).toEqual([motifDeVibration('revelation', true)]);
      // Une prise ou une accusation par tour : « J’ai pris… » attend le tour suivant.
      expect(bouton(montage.racine, 'J’ai pris…').disabled).toBe(true);

      // Au tour suivant, une seule prise suffit : « Échec et paire : Léa gagne ».
      await toucherLaMoitie(montage, 'blancs');
      await toucherLaMoitie(montage, 'noirs');
      await prendre(montage, 'Fou');
      expect(texte(montage.racine, 'titre-fin')).toBe('Échec et paire : Léa gagne');
    });

    it('accusation fausse : « Accusation fausse : la paire de Léa devient fragile », sur les deux moitiés, sans révéler la paire', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await accuser(montage, 'Les cavaliers');

      expect(texte(montage.racine, 'annonce-blancs')).toBe(
        'Accusation fausse : la paire de Léa devient fragile',
      );
      expect(texte(montage.racine, 'annonce-noirs')).toBe(
        'Accusation fausse : la paire de Léa devient fragile',
      );
      expect(texte(montage.racine, 'etat-paire-blancs')).toBe('Paire fragile');
      expect(propre(element(montage.racine, 'cote-noirs').textContent)).not.toMatch(PAIRES);
      expect(montage.sons).toEqual([sonDuMoment('erreur', true)]);
      expect(montage.vibrations).toEqual([motifDeVibration('erreur', true)]);
    });

    it('« Touché » : la paire de Léa devient connue de tous, et Bruno ne peut plus accuser', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await toucherLaMoitie(montage, 'blancs');
      await prendre(montage, 'Tour');

      expect(texte(montage.racine, 'annonce-blancs')).toBe('Touché, Bruno : plus qu’une');
      expect(texte(montage.racine, 'etat-paire-blancs')).toBe('Touché : les tours');
      expect(bouton(montage.racine, 'J’accuse (1)').disabled).toBe(true);
      expect(montage.sons).toEqual([sonDuMoment('elimination', true)]);
    });

    it('la zone d’annonces change de texte quand Léa touche à son tour, l’annonce de Bruno encore là', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      const zone = montage.racine.querySelector(ZONE_DES_PRISES);

      await toucherLaMoitie(montage, 'blancs');
      await prendre(montage, 'Tour');
      const premiere = propre(zone?.textContent);
      expect(premiere).toBe('Touché, Bruno : plus qu’une');

      // Pendant le tour de Léa, l'annonce de Bruno est encore affichée quand elle touche.
      await toucherLaMoitie(montage, 'noirs');
      expect(propre(zone?.textContent)).toBe(premiere);
      await prendre(montage, 'Fou');
      expect(montage.racine.querySelector(ZONE_DES_PRISES)).toBe(zone);
      expect(propre(zone?.textContent)).toBe('Touché, Léa : plus qu’une');
      expect(propre(zone?.textContent)).not.toBe(premiere);
    });
  });

  describe('la fin', () => {
    it('la paire prise : les deux paires révélées sans points à l’écran, le signal de fin et l’historique', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await prendre(montage, 'Fou');
      await toucherLaMoitie(montage, 'blancs');
      await toucherLaMoitie(montage, 'noirs');
      await prendre(montage, 'Fou');

      expect(texte(montage.racine, 'titre-fin')).toBe('Échec et paire : Léa gagne');
      expect(texte(montage.racine, 'bilan-fin')).toBe('Léa a pris la paire de Bruno.');
      expect(
        Array.from(montage.racine.querySelectorAll('[data-testid="resultat-joueur"]')).map(lu),
      ).toEqual(['Léa Blancs Les tours', 'Bruno Noirs Les fous']);
      expect(montage.racine.textContent).not.toMatch(/points|classement/);
      expect(montage.sons.at(-1)).toEqual(sonDuMoment('fin', true));
      const classement = TestBed.inject(ScoresService).classement();
      expect(classement[0]).toEqual({ rang: 1, prenom: 'Léa', points: 3 });
      const historique = montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique.map((partie) => partie.jeu)).toEqual(['echec-et-paire']);
    });

    it('ne compte les points qu’une fois, même après un rechargement sur l’écran de fin, sans rejouer le signal de fin', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await prendre(montage, 'Fou');
      await toucherLaMoitie(montage, 'blancs');
      await toucherLaMoitie(montage, 'noirs');
      await prendre(montage, 'Fou');
      const attendus = [...TestBed.inject(ScoresService).scores()];
      expect(TestBed.inject(ScoresService).classement()[0]).toEqual({
        rang: 1,
        prenom: 'Léa',
        points: 3,
      });

      for (let rechargement = 0; rechargement < 3; rechargement++) {
        TestBed.resetTestingModule();
        const { racine, sons } = await monter(null, montage.stockage);

        expect(texte(racine, 'titre-fin')).toBe('Échec et paire : Léa gagne');
        expect(TestBed.inject(ScoresService).scores()).toEqual(attendus);
        expect(sons).toEqual([]);
      }
      const historique = montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique).toHaveLength(1);
    });

    it('mat déclaré avec « Fin de partie », puis la revanche : couleurs inversées, nouvelles paires', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await toucherLeBouton(montage, 'Fin de partie');
      expect(titre(montage.racine)).toBe('Fin de partie');
      // Sans limite de temps, il n'y a pas de temps à arrêter.
      expect(propre(montage.racine.querySelector('.chapeau')?.textContent)).toBe(
        'Comment la partie s’est-elle finie ?',
      );
      await toucherLeBouton(montage, 'Bruno');

      expect(texte(montage.racine, 'titre-fin')).toBe('Bruno gagne');
      await toucherLeBouton(montage, 'Revanche');

      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      const session = sessionEnregistree(montage.stockage);
      expect(session.configuration.prenoms).toEqual(['Bruno', 'Léa']);
      expect(session.duel.paires).toEqual(['cavalier', 'cavalier']);
      expect(lireReglages(montage.stockage).prenoms).toEqual(['Bruno', 'Léa']);
    });

    it('« Fin de partie » puis « Annuler » : sans limite de temps, la partie continue', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Commencer');
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Annuler');

      expect(boutons(montage.racine, 'J’ai pris…')).toHaveLength(1);
      expect(sessionEnregistree(montage.stockage).etape.phase).toBe('tour');
    });

    it('nulle : personne ne marque', async () => {
      const montage = await monter(prete());
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Nulle');

      expect(texte(montage.racine, 'titre-fin')).toBe('Nulle');
      expect(
        TestBed.inject(ScoresService)
          .classement()
          .every((ligne) => ligne.points === 0),
      ).toBe(true);
    });
  });

  describe('le focus au clavier', () => {
    /** Comme au clavier : le bouton a le focus quand on l'active. */
    async function activerAuClavier(montage: Montage, libelle: string): Promise<void> {
      const cible = bouton(montage.racine, libelle);
      cible.focus();
      cible.click();
      await montage.fixture.whenStable();
      laisserLireLaDeclaration(montage, libelle);
    }

    it('sans limite de temps, « Commencer » passe le focus à « Fin de partie », faute de « Pause »', async () => {
      const montage = await monter(prete());

      await activerAuClavier(montage, 'Commencer');

      expect(boutons(montage.racine, 'Pause')).toHaveLength(0);
      expect(document.activeElement).toBe(bouton(montage.racine, 'Fin de partie'));
    });

    it('avec la pendule, « Commencer », « Pause » puis « Reprendre » passent le focus au bouton qui les remplace', async () => {
      const montage = await monter(prete(AVEC_PENDULE));

      await activerAuClavier(montage, 'Commencer');
      expect(document.activeElement).toBe(bouton(montage.racine, 'Pause'));

      montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
      await activerAuClavier(montage, 'Pause');
      expect(document.activeElement).toBe(bouton(montage.racine, 'Reprendre'));

      montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
      await activerAuClavier(montage, 'Reprendre');
      expect(document.activeElement).toBe(bouton(montage.racine, 'Pause'));
    });

    it('« Fin de partie » puis « Annuler » rendent le focus à « Fin de partie »', async () => {
      const montage = await monter(prete());
      await activerAuClavier(montage, 'Commencer');

      await activerAuClavier(montage, 'Fin de partie');
      await activerAuClavier(montage, 'Annuler');

      expect(document.activeElement).toBe(bouton(montage.racine, 'Fin de partie'));
    });

    it('« J’ai vu ma paire » du 2ᵉ joueur passe le focus à « Commencer »', async () => {
      const montage = await monter(paireVue(prendreEnMain(auDebut())));
      await montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
      await activerAuClavier(montage, 'C’est moi');
      const appui = element(montage.racine, 'bouton-mot');
      await declencher(montage, appui, 'pointerdown');
      await declencher(montage, appui, 'pointerup');

      await activerAuClavier(montage, 'J’ai vu ma paire');

      expect(document.activeElement).toBe(bouton(montage.racine, 'Commencer'));
    });
  });

  describe('avec la pendule', () => {
    it('« Fin de partie » dit que les deux temps sont arrêtés', async () => {
      const montage = await monter(prete(AVEC_PENDULE));
      await toucherLeBouton(montage, 'Commencer');
      await toucherLeBouton(montage, 'Fin de partie');

      expect(propre(montage.racine.querySelector('.chapeau')?.textContent)).toBe(
        'Les deux temps sont arrêtés. Comment la partie s’est-elle finie ?',
      );
    });

    it('montre les temps, et la pause', async () => {
      const montage = await monter(prete(AVEC_PENDULE));
      await toucherLeBouton(montage, 'Commencer');
      await montage.attendre(3_000);

      expect(texte(montage.racine, 'temps-blancs')).toBe('14:57');
      expect(texte(montage.racine, 'temps-noirs')).toBe('5:00');
      await toucherLeBouton(montage, 'Pause');
      expect(boutons(montage.racine, 'J’ai pris…')).toHaveLength(0);
      expect(boutons(montage.racine, 'Reprendre')).toHaveLength(1);
    });

    it('ignore le second toucher d’un double toucher sur « Pause » : la partie reste en pause', async () => {
      const montage = await monter(prete(AVEC_PENDULE));
      await toucherLeBouton(montage, 'Commencer');
      await montage.attendre(3_000);
      await toucherLeBouton(montage, 'Pause');

      montage.avancerLHorloge(100);
      await toucherLeBouton(montage, 'Reprendre');

      expect(boutons(montage.racine, 'Reprendre')).toHaveLength(1);
      await montage.attendre(2_000);
      expect(texte(montage.racine, 'temps-blancs')).toBe('14:57');
    });

    it('garde le choix de la pièce ouvert pendant que le temps s’écoule', async () => {
      const montage = await monter(prete(AVEC_PENDULE));
      await toucherLeBouton(montage, 'Commencer');
      await toucherLeBouton(montage, 'J’ai pris…');
      const tour = bouton(montage.racine, 'Tour');
      await montage.attendre(1_000);

      expect(bouton(montage.racine, 'Tour')).toBe(tour);
      await toucherLeBouton(montage, 'Tour');
      expect(texte(montage.racine, 'annonce-blancs')).toBe('Manqué, Léa');
    });

    it('après un rechargement en plein tour : le temps est décompté, la partie revient en pause', async () => {
      const montage = await monter(
        commencer(prete(AVEC_PENDULE), { murale: MURALE - 30_000, monotone: 5 }),
      );

      expect(texte(montage.racine, 'consigne-pendule')).toBe(
        'La page a été rechargée : le temps écoulé a été décompté et la partie s’est mise en pause.',
      );
      expect(texte(montage.racine, 'temps-blancs')).toBe('14:30');
      expect(texte(montage.racine, 'etat-paire-blancs')).toBe('Paire secrète');
    });

    it('« Fin de partie » au moment de la chute : l’écran de fin, perdu au temps', async () => {
      const montage = await monter(prete({ ...AVEC_PENDULE, minutes: [1, 5] }));
      await toucherLeBouton(montage, 'Commencer');
      montage.avancerLHorloge(61_000);
      await toucherLeBouton(montage, 'Fin de partie');

      expect(texte(montage.racine, 'titre-fin')).toBe('Bruno gagne au temps');
      expect(montage.vibrations).toEqual([motifDeVibration('chute', true)]);
    });

    it('met la partie en pause quand on quitte l’écran en plein tour', async () => {
      const montage = await monter(prete(AVEC_PENDULE));
      await toucherLeBouton(montage, 'Commencer');
      await montage.attendre(3_000);

      montage.fixture.destroy();

      const session = sessionEnregistree(montage.stockage);
      expect(session.etape).toEqual({
        phase: 'pause',
        joueur: 0,
        apresRechargement: false,
        priseDeclaree: false,
        accusationFaite: false,
      });
      expect(session.restants[0]).toBeLessThanOrEqual(15 * MINUTE - 3_000);
    });
  });

  it('garde l’écran allumé pendant la partie, et le rend en partant', async () => {
    const montage = await monter(prete());
    expect(montage.veille).toEqual(['activer']);

    montage.fixture.destroy();
    expect(montage.veille).toEqual(['activer', 'desactiver']);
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
    async function revancheDevantTom(configuration: Configuration = EXEMPLE): Promise<Montage> {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, TABLE);
      const montage = await monter(prete(configuration), stockage);
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Nulle');
      await toucherLeBouton(montage, 'Revanche');
      return montage;
    }

    /** Les fins proposées à « Comment ça finit ? », dans l'ordre de l'écran. */
    const finsProposees = (racine: HTMLElement): string[] =>
      Array.from(racine.querySelectorAll('input[name="pari-fin"]')).map((choix) =>
        propre(choix.closest('label')?.textContent),
      );

    it('sans pendule, Tom parie sur la paire prise, le mat ou la nulle, pas sur le temps', async () => {
      const montage = await revancheDevantTom();
      await prendreLeTelephone(montage);

      expect(titre(montage.racine)).toBe('Tom, fais tes paris');
      expect(finsProposees(montage.racine)).toEqual(['Paire prise', 'Mat ou abandon', 'Nulle']);
    });

    it('avec la pendule, Tom peut aussi parier sur une fin au temps', async () => {
      const montage = await revancheDevantTom(AVEC_PENDULE);
      await prendreLeTelephone(montage);

      expect(titre(montage.racine)).toBe('Tom, fais tes paris');
      expect(finsProposees(montage.racine)).toEqual([
        'Paire prise',
        'Mat ou abandon',
        'Au temps',
        'Nulle',
      ]);
    });

    it('une partie finie par la paire prise rend « Juste » au pari « Paire prise »', async () => {
      const montage = await revancheDevantTom();
      const { racine } = montage;
      await prendreLeTelephone(montage);
      for (const choix of ['Bruno', 'Personne', 'Paire prise']) {
        await choisir(montage, choix);
      }
      await toucherLeBouton(montage, 'C’est parié');
      for (let joueur = 0; joueur < 2; joueur++) {
        await prendreLeTelephone(montage);
        await declencher(montage, element(racine, 'bouton-mot'), 'pointerdown');
        await declencher(montage, element(racine, 'bouton-mot'), 'pointerup');
        await toucherLeBouton(montage, 'J’ai vu ma paire');
      }
      // La revanche donne les cavaliers à chacun : Bruno, aux blancs, prend ceux de Léa.
      await toucherLeBouton(montage, 'Commencer');
      await prendre(montage, 'Cavalier');
      await toucherLaMoitie(montage, 'blancs');
      await toucherLaMoitie(montage, 'noirs');
      await prendre(montage, 'Cavalier');
      expect(texte(racine, 'titre-fin')).toBe('Échec et paire : Bruno gagne');
      await toucherLeBouton(montage, 'Personne');

      const [parieur] = Array.from(racine.querySelectorAll('[data-testid="parieur"]'));
      const verdicts = Array.from(parieur.querySelectorAll('li')).map((pari) =>
        propre(pari.textContent),
      );
      expect(verdicts).toContain('Comment ça finit ? Paire prise. Juste');
      expect(texte(racine, 'parieur')).toContain('3 paris justes');
    });

    it('un double toucher sur le dernier « C’est parié » laisse le téléphone passer à Bruno', async () => {
      const montage = await revancheDevantTom();
      await prendreLeTelephone(montage);
      for (const choix of ['Bruno', 'Léa (noirs)', 'Mat ou abandon']) {
        await choisir(montage, choix);
      }
      await toucherLeBouton(montage, 'C’est parié');
      await toucherLeBouton(montage, 'C’est moi');
      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(absent(montage.racine, 'bouton-mot')).toBe(true);
    });

    it('une partie enregistrée sans paris se joue et finit sans eux', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, TABLE);
      const { racine } = await monter(prete(), stockage);
      expect(racine.querySelector('app-prise-de-paris')).toBeNull();
    });

    it('à la revanche, Tom parie avant le premier coup, et la fin dévoile son pari', async () => {
      const montage = await revancheDevantTom();
      const { racine, stockage } = montage;
      expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Tom');
      await prendreLeTelephone(montage);
      for (const choix of ['Bruno', 'Léa (noirs)', 'Mat ou abandon']) {
        await choisir(montage, choix);
      }
      await toucherLeBouton(montage, 'C’est parié');
      // Les paires secrètes se découvrent après les paris.
      expect(titre(racine)).toBe('Passe le téléphone à Bruno');
      for (let joueur = 0; joueur < 2; joueur++) {
        await prendreLeTelephone(montage);
        await declencher(montage, element(racine, 'bouton-mot'), 'pointerdown');
        await declencher(montage, element(racine, 'bouton-mot'), 'pointerup');
        await toucherLeBouton(montage, 'J’ai vu ma paire');
      }
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Bruno');
      await toucherLeBouton(montage, 'Léa (noirs)');
      expect(texte(racine, 'meilleur-flair')).toBe('Meilleur flair : Tom');
      expect(texte(racine, 'defi')).toBe('Tom peut défier Bruno.');
      expect(texte(racine, 'parieur')).toContain('3 paris justes');

      await toucherLeBouton(montage, 'Retour à l’accueil');
      expect(stockage.lire('echec-et-paire:paris', null, (v): v is null => v !== null)).toBeNull();
    });
  });
});
