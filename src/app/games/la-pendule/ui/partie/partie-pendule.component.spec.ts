import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import { HORLOGE_MONOTONE } from '../../../../core/horloge-monotone.token';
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
import type { Configuration } from '../../domaine/types';
import { CLE_SESSION_PENDULE } from '../../session/cles';
import { lireReglages } from '../../session/reglages';
import { commencer, demarrerSession, toucher } from '../../session/session';
import type { SessionPendule } from '../../session/types';
import { estSessionPendule } from '../../session/validation';
import { SessionPenduleStore } from '../session-pendule.store';
import { PartiePenduleComponent } from './partie-pendule.component';

/** L'heure murale et l'horloge monotone au montage de l'écran. */
const MURALE = 1_700_000_000_000;
const MONOTONE = 1_000_000;
const MINUTE = 60_000;

const EXEMPLE: Configuration = { prenoms: ['Léa', 'Bruno'], minutes: [15, 5], ajout: 0 };

const auDebut = (configuration: Configuration = EXEMPLE): SessionPendule =>
  demarrerSession(configuration);

interface Montage {
  readonly fixture: ComponentFixture<PartiePenduleComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly vibrations: readonly (readonly number[])[];
  readonly veille: readonly string[];
  /** Fait passer le temps, horloges et minuteries ensemble. */
  readonly attendre: (millisecondes: number) => Promise<void>;
  /** Fait passer le temps sans qu'aucune minuterie parte : entre deux rafraîchissements. */
  readonly avancerLHorloge: (millisecondes: number) => void;
}

interface Appareil {
  readonly sonsActifs?: boolean;
  /** Le stockage du téléphone, pour remonter l'écran comme après un rechargement. */
  readonly stockage?: Stockage;
}

/** Sans session (`null`), l'écran reprend celle déjà enregistrée dans le stockage. */
async function monter(
  session: SessionPendule | null,
  { sonsActifs = true, stockage = creerStockageEnMemoire() }: Appareil = {},
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_PENDULE, session);
  }
  stockage.ecrire(CLE_SONS, sonsActifs);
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
      SessionPenduleStore,
    ],
  });
  const fixture = TestBed.createComponent(PartiePenduleComponent);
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
      // Par petits pas, comme le temps qui passe : chaque minuterie part à son heure.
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

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

const aUnBouton = (racine: HTMLElement, libelle: string): boolean =>
  Array.from(racine.querySelectorAll('button')).some(
    (candidat) => propre(candidat.textContent) === libelle,
  );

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

async function toucherLaMoitie(montage: Montage, camp: 'blancs' | 'noirs'): Promise<void> {
  element(montage.racine, `moitie-${camp}`).click();
  await montage.fixture.whenStable();
}

const temps = (montage: Montage, camp: 'blancs' | 'noirs'): string =>
  texte(montage.racine, `temps-${camp}`);

const auTrait = (montage: Montage, camp: 'blancs' | 'noirs'): boolean =>
  element(montage.racine, `moitie-${camp}`).dataset['auTrait'] === 'true';

/** Le texte réservé aux lecteurs d'écran dans la moitié d'un camp : `null` s'il n'y en a pas. */
function annonceAuTrait(montage: Montage, camp: 'blancs' | 'noirs'): string | null {
  const annonce = element(montage.racine, `moitie-${camp}`).querySelector(
    '[data-testid="annonce-au-trait"]',
  );
  return annonce === null ? null : (annonce.textContent ?? '').replace(/\u00a0/g, ' ');
}

/** La zone lue par les lecteurs d'écran quand le trait passe ou qu'un temps passe en alerte. */
function zoneDAnnonces(montage: Montage): HTMLElement {
  const zones = montage.racine.querySelectorAll<HTMLElement>('[role="status"]');
  expect(zones).toHaveLength(1);
  return zones[0];
}

const annonce = (zone: HTMLElement): string =>
  (zone.textContent ?? '').replace(/\u00a0/g, ' ').trim();

function sessionEnregistree(stockage: Stockage): SessionPendule {
  const session = stockage.lire<SessionPendule | null>(
    CLE_SESSION_PENDULE,
    null,
    (valeur): valeur is SessionPendule | null => valeur === null || estSessionPendule(valeur),
  );
  if (session === null) {
    throw new Error('Aucune session enregistrée');
  }
  return session;
}

/** Bruno a 1 minute ; on commence, Léa joue aussitôt, et le temps de Bruno part. */
async function papiAUneMinute(appareil: Appareil = {}): Promise<Montage> {
  const montage = await monter(auDebut({ ...EXEMPLE, minutes: [15, 1] }), appareil);
  await toucherLeBouton(montage, 'Commencer');
  await toucherLaMoitie(montage, 'blancs');
  return montage;
}

describe('PartiePenduleComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  describe('la pendule', () => {
    it('montre les deux moitiés : les noirs en haut, tournés vers l’autre côté, les blancs en bas', async () => {
      const { racine } = await monter(auDebut());
      const [haut, bas] = Array.from(
        racine.querySelectorAll<HTMLElement>('[data-testid^="moitie-"]'),
      );

      expect(haut.dataset['testid']).toBe('moitie-noirs');
      expect(haut.dataset['retournee']).toBe('true');
      expect(bas.dataset['testid']).toBe('moitie-blancs');
      expect(bas.dataset['retournee']).toBe('false');
      expect(lu(bas)).toBe('Léa Blancs 15:00');
      expect(lu(haut)).toBe('Bruno Noirs 5:00');
    });

    it('attend « Commencer » : toucher une moitié avant ne fait rien', async () => {
      const montage = await monter(auDebut());
      expect(texte(montage.racine, 'consigne-pendule')).toBe(
        'Pose le téléphone à côté de l’échiquier, chaque moitié face à son joueur. Léa a les blancs et commence.',
      );

      await toucherLaMoitie(montage, 'blancs');
      await montage.attendre(2_000);

      expect(sessionEnregistree(montage.stockage).etape).toEqual({ phase: 'pret' });
      expect(temps(montage, 'blancs')).toBe('15:00');
    });

    it('« Commencer » fait s’écouler le temps des blancs, puis chaque moitié passe le tour', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');
      await montage.attendre(3_000);

      expect(temps(montage, 'blancs')).toBe('14:57');
      expect(auTrait(montage, 'blancs')).toBe(true);
      expect(auTrait(montage, 'noirs')).toBe(false);

      await toucherLaMoitie(montage, 'blancs');
      await montage.attendre(10_000);

      expect(temps(montage, 'blancs')).toBe('14:57');
      expect(temps(montage, 'noirs')).toBe('4:50');
      expect(auTrait(montage, 'noirs')).toBe(true);
      expect(sessionEnregistree(montage.stockage).restants).toEqual([
        15 * MINUTE - 3_000,
        5 * MINUTE,
      ]);
    });

    it('ignore la moitié de celui dont ce n’est pas le tour, et un double toucher', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');
      await toucherLaMoitie(montage, 'noirs');
      expect(auTrait(montage, 'blancs')).toBe(true);

      await toucherLaMoitie(montage, 'blancs');
      await toucherLaMoitie(montage, 'blancs');
      expect(auTrait(montage, 'noirs')).toBe(true);
    });

    it('dit aux lecteurs d’écran à qui c’est de jouer, sans rien changer à l’écran', async () => {
      const montage = await monter(auDebut());
      expect(annonceAuTrait(montage, 'blancs')).toBeNull();
      expect(annonceAuTrait(montage, 'noirs')).toBeNull();

      await toucherLeBouton(montage, 'Commencer');
      expect(annonceAuTrait(montage, 'blancs')).toBe(', à toi de jouer');
      expect(annonceAuTrait(montage, 'noirs')).toBeNull();
      expect(
        element(montage.racine, 'annonce-au-trait').classList.contains('visuellement-cache'),
      ).toBe(true);

      await toucherLaMoitie(montage, 'blancs');
      expect(annonceAuTrait(montage, 'blancs')).toBeNull();
      expect(annonceAuTrait(montage, 'noirs')).toBe(', à toi de jouer');

      montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucherLeBouton(montage, 'Pause');
      expect(annonceAuTrait(montage, 'blancs')).toBeNull();
      expect(annonceAuTrait(montage, 'noirs')).toBeNull();
    });
  });

  describe('les annonces aux lecteurs d’écran', () => {
    it('une zone cachée, là et vide avant « Commencer », qui reste la même ensuite', async () => {
      const montage = await monter(auDebut());
      const zone = zoneDAnnonces(montage);
      expect(zone.classList.contains('visuellement-cache')).toBe(true);
      expect(annonce(zone)).toBe('');

      await toucherLeBouton(montage, 'Commencer');
      expect(zoneDAnnonces(montage)).toBe(zone);
      expect(annonce(zone)).toBe('');
    });

    it('disent à qui passe le trait, à chaque moitié touchée', async () => {
      const montage = await monter(auDebut());
      const zone = zoneDAnnonces(montage);
      await toucherLeBouton(montage, 'Commencer');

      await toucherLaMoitie(montage, 'blancs');
      expect(zoneDAnnonces(montage)).toBe(zone);
      expect(annonce(zone)).toBe('À Bruno de jouer.');

      await toucherLaMoitie(montage, 'noirs');
      expect(zoneDAnnonces(montage)).toBe(zone);
      expect(annonce(zone)).toBe('À Léa de jouer.');
    });

    it('se taisent en pause, et n’annoncent rien de nouveau à la reprise', async () => {
      const montage = await monter(auDebut());
      const zone = zoneDAnnonces(montage);
      await toucherLeBouton(montage, 'Commencer');
      await toucherLaMoitie(montage, 'blancs');

      montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucherLeBouton(montage, 'Pause');
      expect(zoneDAnnonces(montage)).toBe(zone);
      expect(annonce(zone)).toBe('');

      montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucherLeBouton(montage, 'Reprendre');
      expect(zoneDAnnonces(montage)).toBe(zone);
      expect(annonce(zone)).toBe('');
    });

    it('annoncent une seule fois le passage sous 10 secondes', async () => {
      const montage = await papiAUneMinute();
      const zone = zoneDAnnonces(montage);
      expect(annonce(zone)).toBe('À Bruno de jouer.');

      await montage.attendre(50_000);
      expect(annonce(zone)).toBe('À Bruno de jouer.');

      await montage.attendre(500);
      expect(annonce(zone)).toBe('Bruno, moins de 10 secondes.');
      const noeud = zone.firstChild;

      await montage.attendre(2_000);
      expect(zoneDAnnonces(montage)).toBe(zone);
      expect(annonce(zone)).toBe('Bruno, moins de 10 secondes.');
      expect(zone.firstChild).toBe(noeud);
    });
  });

  describe('les 10 dernières secondes', () => {
    it('passent aux dixièmes, en rouge, et bipent à chaque seconde', async () => {
      const montage = await papiAUneMinute();
      await montage.attendre(50_000);

      expect(temps(montage, 'noirs')).toBe('0:10');
      expect(element(montage.racine, 'moitie-noirs').dataset['alerte']).toBe('false');
      expect(montage.sons).toEqual([]);

      await montage.attendre(500);
      expect(temps(montage, 'noirs')).toBe('9,5');
      expect(element(montage.racine, 'moitie-noirs').dataset['alerte']).toBe('true');
      expect(montage.sons).toEqual([sonDuMoment('bip', true)]);

      await montage.attendre(2_000);
      expect(temps(montage, 'noirs')).toBe('7,5');
      expect(montage.sons).toHaveLength(3);
    });

    it('ne rebipent pas dans la même seconde après « Pause » puis « Reprendre »', async () => {
      const montage = await papiAUneMinute();
      await montage.attendre(50_500);
      expect(montage.sons).toHaveLength(1);

      await toucherLeBouton(montage, 'Pause');
      montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucherLeBouton(montage, 'Reprendre');
      await montage.attendre(200);
      expect(montage.sons).toHaveLength(1);

      await montage.attendre(1_000);
      expect(montage.sons).toHaveLength(2);
    });

    it('restent silencieuses quand les sons sont coupés', async () => {
      const montage = await papiAUneMinute({ sonsActifs: false });
      await montage.attendre(55_000);

      expect(temps(montage, 'noirs')).toBe('5,0');
      expect(montage.sons).toEqual([]);
    });

    it('à zéro : Léa gagne au temps, le téléphone vibre, et la victoire compte', async () => {
      const montage = await papiAUneMinute();
      await montage.attendre(60_100);

      expect(texte(montage.racine, 'titre-fin')).toBe('Léa gagne au temps');
      expect(texte(montage.racine, 'bilan-fin')).toBe('Le temps de Bruno est tombé à zéro.');
      expect(montage.vibrations).toEqual([motifDeVibration('chute', true)]);
      const classement = TestBed.inject(ScoresService).classement();
      expect(classement.map(({ prenom, points }) => ({ prenom, points }))).toEqual([
        { prenom: 'Léa', points: 3 },
        { prenom: 'Bruno', points: 0 },
      ]);
      const historique = montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique).toHaveLength(1);
      expect(historique[0].jeu).toBe('la-pendule');
    });
  });

  describe('les points', () => {
    /** Remonte l'écran sur le même stockage, plusieurs fois, comme une page rechargée. */
    async function recharger(stockage: Stockage, titreAttendu: string): Promise<void> {
      const attendus = [...TestBed.inject(ScoresService).scores()];
      for (let rechargement = 0; rechargement < 3; rechargement++) {
        TestBed.resetTestingModule();
        const { racine } = await monter(null, { stockage });

        expect(texte(racine, 'titre-fin')).toBe(titreAttendu);
        expect(TestBed.inject(ScoresService).scores()).toEqual(attendus);
      }
      expect(stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toHaveLength(1);
    }

    it('victoire au temps : ne compte les points qu’une fois, même après un rechargement sur l’écran de fin', async () => {
      const montage = await papiAUneMinute();
      await montage.attendre(60_100);
      expect(TestBed.inject(ScoresService).classement()[0]).toEqual({
        rang: 1,
        prenom: 'Léa',
        points: 3,
      });

      await recharger(montage.stockage, 'Léa gagne au temps');
    });

    it('victoire déclarée : ne compte les points qu’une fois, même après un rechargement sur l’écran de fin', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Bruno');
      expect(TestBed.inject(ScoresService).classement()[0]).toEqual({
        rang: 1,
        prenom: 'Bruno',
        points: 3,
      });

      await recharger(montage.stockage, 'Bruno gagne');
    });

    it('temps tombé pendant que l’écran était fermé : la victoire compte une fois à la réouverture', async () => {
      // Sur l'ancienne page, Léa a joué, puis le temps de Bruno (1 minute) a filé écran fermé.
      const debut = { murale: MURALE - 5 * MINUTE, monotone: 5 };
      const lancee = commencer(auDebut({ ...EXEMPLE, minutes: [15, 1] }), debut);
      const brunoAuTrait = toucher(lancee, 0, { murale: debut.murale + 1_000, monotone: 1_005 });
      expect(brunoAuTrait.etape).toMatchObject({ phase: 'tour', joueur: 1 });

      const montage = await monter(brunoAuTrait);

      expect(texte(montage.racine, 'titre-fin')).toBe('Léa gagne au temps');
      const classement = TestBed.inject(ScoresService).classement();
      expect(classement.map(({ prenom, points }) => ({ prenom, points }))).toEqual([
        { prenom: 'Léa', points: 3 },
        { prenom: 'Bruno', points: 0 },
      ]);
      const historique = montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique).toHaveLength(1);
      expect(historique[0].jeu).toBe('la-pendule');

      await recharger(montage.stockage, 'Léa gagne au temps');
    });
  });

  describe('la pause', () => {
    it('arrête les deux temps, le dit, puis « Reprendre » relance le joueur au trait', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');
      await montage.attendre(2_000);
      await toucherLeBouton(montage, 'Pause');

      expect(texte(montage.racine, 'consigne-pendule')).toBe(
        'Pause : les deux temps sont arrêtés.',
      );
      await montage.attendre(60_000);
      expect(temps(montage, 'blancs')).toBe('14:58');

      await toucherLeBouton(montage, 'Reprendre');
      await montage.attendre(1_000);
      expect(temps(montage, 'blancs')).toBe('14:57');
      expect(aUnBouton(montage.racine, 'Pause')).toBe(true);
    });

    it('ignore le second toucher d’un double toucher sur « Pause » : la partie reste en pause', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');
      await montage.attendre(2_000);
      await toucherLeBouton(montage, 'Pause');

      montage.avancerLHorloge(100);
      await toucherLeBouton(montage, 'Reprendre');

      expect(aUnBouton(montage.racine, 'Reprendre')).toBe(true);
      expect(texte(montage.racine, 'consigne-pendule')).toBe(
        'Pause : les deux temps sont arrêtés.',
      );
      await montage.attendre(5_000);
      expect(temps(montage, 'blancs')).toBe('14:58');
    });

    it('ignore le second toucher d’un double toucher sur « Commencer » : la partie est en cours', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');

      montage.avancerLHorloge(100);
      await toucherLeBouton(montage, 'Pause');

      expect(aUnBouton(montage.racine, 'Pause')).toBe(true);
      await montage.attendre(1_000);
      expect(temps(montage, 'blancs')).toBe('14:59');
    });

    it('accepte « Reprendre » touché une demi-seconde après « Pause »', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');
      await montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucherLeBouton(montage, 'Pause');

      montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucherLeBouton(montage, 'Reprendre');

      expect(aUnBouton(montage.racine, 'Pause')).toBe(true);
    });

    it('après un rechargement : décompte le temps écoulé, met la partie en pause et le dit', async () => {
      // Le tour de Léa a commencé 30 secondes avant le rechargement, sur l'ancienne page.
      const montage = await monter(commencer(auDebut(), { murale: MURALE - 30_000, monotone: 5 }));

      expect(texte(montage.racine, 'consigne-pendule')).toBe(
        'La page a été rechargée : le temps écoulé a été décompté et la partie s’est mise en pause.',
      );
      expect(temps(montage, 'blancs')).toBe('14:30');
      await montage.attendre(5_000);
      expect(temps(montage, 'blancs')).toBe('14:30');
      expect(aUnBouton(montage.racine, 'Reprendre')).toBe(true);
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

    it('« Commencer », « Pause » puis « Reprendre » passent le focus au bouton qui les remplace', async () => {
      const montage = await monter(auDebut());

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
      const montage = await monter(auDebut());
      await activerAuClavier(montage, 'Commencer');

      await activerAuClavier(montage, 'Fin de partie');
      await activerAuClavier(montage, 'Annuler');

      expect(document.activeElement).toBe(bouton(montage.racine, 'Fin de partie'));
    });

    it('« Fin de partie », « Nulle » puis « Revanche » passent le focus à « Commencer »', async () => {
      const montage = await monter(auDebut());

      await activerAuClavier(montage, 'Fin de partie');
      await activerAuClavier(montage, 'Nulle');
      await activerAuClavier(montage, 'Revanche');

      expect(document.activeElement).toBe(bouton(montage.racine, 'Commencer'));
    });
  });

  describe('la fin de partie déclarée', () => {
    it('arrête les temps, demande comment elle s’est finie, et « Annuler » revient en pause', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');
      await toucherLeBouton(montage, 'Fin de partie');

      expect(titre(montage.racine)).toBe('Fin de partie');
      expect(texte(montage.racine, 'question-vainqueur')).toBe('Mat ou abandon : qui gagne ?');
      expect(aUnBouton(montage.racine, 'Léa')).toBe(true);
      expect(aUnBouton(montage.racine, 'Bruno')).toBe(true);
      expect(aUnBouton(montage.racine, 'Nulle')).toBe(true);

      await montage.attendre(10_000);
      await toucherLeBouton(montage, 'Annuler');
      expect(temps(montage, 'blancs')).toBe('15:00');
      expect(aUnBouton(montage.racine, 'Reprendre')).toBe(true);
    });

    it('mat ou abandon : le vainqueur désigné gagne, sans points à l’écran', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Commencer');
      await montage.attendre(5_000);
      await toucherLaMoitie(montage, 'blancs');
      await montage.attendre(4_000);
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Bruno');

      expect(texte(montage.racine, 'titre-fin')).toBe('Bruno gagne');
      expect(
        Array.from(montage.racine.querySelectorAll('[data-testid="resultat-joueur"]')).map(lu),
      ).toEqual(['Léa Blancs 14:55', 'Bruno Noirs 4:56']);
      expect(montage.racine.textContent).not.toMatch(/points|classement/);
      const classement = TestBed.inject(ScoresService).classement();
      expect(classement[0]).toEqual({ rang: 1, prenom: 'Bruno', points: 3 });
    });

    it('nulle : personne ne gagne', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Nulle');

      expect(texte(montage.racine, 'titre-fin')).toBe('Nulle');
      expect(texte(montage.racine, 'bilan-fin')).toBe('Personne ne gagne.');
      expect(
        TestBed.inject(ScoresService)
          .classement()
          .every((ligne) => ligne.points === 0),
      ).toBe(true);
    });

    it('nulle avec l’option « Armageddon » : les noirs gagnent', async () => {
      const montage = await monter(auDebut({ ...EXEMPLE, armageddon: true }));
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Nulle');

      expect(texte(montage.racine, 'titre-fin')).toBe('Bruno gagne');
      expect(texte(montage.racine, 'bilan-fin')).toBe(
        'Nulle avec l’option « Armageddon » : les noirs gagnent.',
      );
      expect(
        Array.from(montage.racine.querySelectorAll('[data-testid="resultat-joueur"]')).map(lu),
      ).toEqual(['Léa Blancs 15:00', 'Bruno Noirs 5:00']);
      expect(TestBed.inject(ScoresService).classement()[0]).toEqual({
        rang: 1,
        prenom: 'Bruno',
        points: 3,
      });
    });

    it('« Fin de partie » au moment de la chute : l’écran de fin, puis la revanche sur la pendule', async () => {
      const montage = await papiAUneMinute();
      // Le temps de Bruno tombe entre deux rafraîchissements de la pendule.
      montage.avancerLHorloge(61_000);
      await toucherLeBouton(montage, 'Fin de partie');

      expect(texte(montage.racine, 'titre-fin')).toBe('Léa gagne au temps');
      await toucherLeBouton(montage, 'Revanche');

      expect(aUnBouton(montage.racine, 'Commencer')).toBe(true);
      expect(absent(montage.racine, 'question-vainqueur')).toBe(true);
    });

    it('« Revanche » ne touche pas au classement ni à l’historique', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Bruno');
      const scores = [...TestBed.inject(ScoresService).scores()];

      await toucherLeBouton(montage, 'Revanche');

      expect(TestBed.inject(ScoresService).scores()).toEqual(scores);
      expect(montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toHaveLength(1);
    });

    it('« Revanche » : couleurs inversées, mêmes temps, la pendule attend « Commencer »', async () => {
      const montage = await monter(auDebut());
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Nulle');
      await toucherLeBouton(montage, 'Revanche');

      expect(lu(element(montage.racine, 'moitie-blancs'))).toBe('Bruno Blancs 5:00');
      expect(lu(element(montage.racine, 'moitie-noirs'))).toBe('Léa Noirs 15:00');
      expect(sessionEnregistree(montage.stockage).etape).toEqual({ phase: 'pret' });
      expect(lireReglages(montage.stockage)).toEqual({
        prenoms: ['Bruno', 'Léa'],
        minutes: [5, 15],
        ajout: 0,
        armageddon: false,
      });
    });
  });

  it('met la partie en pause quand on quitte l’écran en plein tour', async () => {
    const montage = await monter(auDebut());
    await toucherLeBouton(montage, 'Commencer');
    await montage.attendre(3_000);

    montage.fixture.destroy();

    const session = sessionEnregistree(montage.stockage);
    expect(session.etape).toEqual({ phase: 'pause', joueur: 0, apresRechargement: false });
    expect(session.restants[0]).toBeLessThanOrEqual(15 * MINUTE - 3_000);
  });

  it('constate la chute en quittant l’écran si le temps est tombé', async () => {
    const montage = await papiAUneMinute();
    montage.avancerLHorloge(61_000);

    montage.fixture.destroy();

    expect(sessionEnregistree(montage.stockage).etape).toEqual({
      phase: 'fin',
      issue: { comment: 'temps', gagnant: 0 },
    });
  });

  it('garde l’écran allumé pendant la partie, et le rend en partant', async () => {
    const montage = await monter(auDebut());
    expect(montage.veille).toEqual(['activer']);

    montage.fixture.destroy();
    expect(montage.veille).toEqual(['activer', 'desactiver']);
    expect(absent(montage.racine, 'titre-fin')).toBe(true);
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
      const montage = await monter(auDebut(), { stockage });
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Nulle');
      await toucherLeBouton(montage, 'Revanche');
      return montage;
    }

    it('une partie enregistrée sans paris se joue et finit sans eux', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, TABLE);
      const { racine } = await monter(auDebut(), { stockage });
      expect(racine.querySelector('app-prise-de-paris')).toBeNull();
    });

    it('à la revanche, Tom parie avant le premier coup, et la fin dévoile son pari', async () => {
      const montage = await revancheDevantTom();
      const { racine, stockage } = montage;
      expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Tom');
      // Un toucher aussitôt l’écran apparu serait pris pour un double toucher.
      montage.avancerLHorloge(DELAI_ENTRE_DEUX_TOUCHERS);
      await toucherLeBouton(montage, 'C’est moi');
      for (const choix of ['Bruno', 'Léa (noirs)', 'Mat ou abandon']) {
        await choisir(montage, choix);
      }
      await toucherLeBouton(montage, 'C’est parié');
      expect(aUnBouton(racine, 'Commencer')).toBe(true);
      await toucherLeBouton(montage, 'Fin de partie');
      await toucherLeBouton(montage, 'Bruno');
      await toucherLeBouton(montage, 'Léa (noirs)');
      expect(texte(racine, 'meilleur-flair')).toBe('Meilleur flair : Tom');
      expect(texte(racine, 'defi')).toBe('Tom peut défier Bruno.');
      expect(texte(racine, 'parieur')).toContain('3 paris justes');

      await toucherLeBouton(montage, 'Retour à l’accueil');
      expect(stockage.lire('la-pendule:paris', null, (v): v is null => v !== null)).toBeNull();
    });
  });
});
