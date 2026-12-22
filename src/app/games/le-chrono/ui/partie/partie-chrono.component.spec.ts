import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE_MONOTONE } from '../../../../core/horloge-monotone.token';
import { CLE_SONS } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS, motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type Son } from '../../../../core/son/sons';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_SESSION_CHRONO } from '../../session/cles';
import { arreter, cEstMoi, demarrerSession, mancheSuivante, partir } from '../../session/session';
import type { SessionChrono } from '../../session/types';
import { estSessionChrono } from '../../session/validation';
import { SessionChronoStore } from '../session-chrono.store';
import { PartieChronoComponent } from './partie-chrono.component';

const DEBUT = 1_000_000;
const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

/** Un essai joué dans la session : « C’est moi », « Partir », puis « Stop » `duree` ms plus tard. */
function essai(session: SessionChrono, duree: number): SessionChrono {
  return arreter(partir(cEstMoi(session), 0), duree);
}

const auDebut = (): SessionChrono => demarrerSession({ prenoms: PRENOMS, manches: 3 });

/** Alice a joué (9,62 s) : le téléphone passe à Bruno. */
const auTourDeBruno = (): SessionChrono => essai(auDebut(), 9_620);

/** Alice et Bruno ont joué : à Chloé de finir la manche de l'exemple. */
const auTourDeChloe = (): SessionChrono => essai(auTourDeBruno(), 10_410);

/** Révélation de la dernière manche : Alice 1 s, Bruno 2 s, Chloé 3 s à chaque manche. */
function auDernierBilan(): SessionChrono {
  let session = auDebut();
  for (;;) {
    session = essai(essai(essai(session, 1_000), 2_000), 3_000);
    if (session.manche === 3) {
      return session;
    }
    session = mancheSuivante(session);
  }
}

interface Montage {
  readonly fixture: ComponentFixture<PartieChronoComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly vibrations: readonly (readonly number[])[];
  /** Fait passer le temps, horloge et minuteries ensemble. */
  readonly attendre: (millisecondes?: number) => Promise<void>;
}

interface Appareil {
  readonly sonsActifs?: boolean;
  readonly vibrationsActives?: boolean;
}

async function monter(
  session: SessionChrono,
  { sonsActifs = true, vibrationsActives = true }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_SESSION_CHRONO, session);
  stockage.ecrire(CLE_SONS, sonsActifs);
  stockage.ecrire(CLE_VIBRATIONS, vibrationsActives);
  let maintenant = DEBUT;
  const sons: Son[] = [];
  const vibrations: (readonly number[])[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: HORLOGE_MONOTONE, useValue: () => maintenant },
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
        useValue: { activer: () => undefined, desactiver: () => undefined },
      },
      SessionChronoStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieChronoComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    sons,
    vibrations,
    attendre: async (millisecondes = 1_000) => {
      // Par petits pas, comme le temps qui passe : chaque minuterie part à son heure.
      for (let reste = millisecondes; reste > 0; reste -= 10) {
        const pas = Math.min(10, reste);
        maintenant += pas;
        vi.advanceTimersByTime(pas);
      }
      await fixture.whenStable();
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

const elements = (racine: HTMLElement, testId: string): HTMLElement[] =>
  Array.from(racine.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

const absent = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) === null;

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[ \t\r\n\u00a0]+/g, ' ').trim() ?? '';

const texte = (racine: HTMLElement, testId: string): string =>
  propre(element(racine, testId).textContent);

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

/** Les textes d'un élément, morceau par morceau, séparés d'une espace comme à l'écran. */
function lu(element: HTMLElement): string {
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

const titre = (racine: HTMLElement): string => propre(racine.querySelector('h1')?.textContent);

/** Un toucher, un peu après l'arrivée de l'écran. */
async function toucher(montage: Montage, libelle: string): Promise<void> {
  await montage.attendre();
  bouton(montage.racine, libelle).click();
  await montage.fixture.whenStable();
}

/** Un toucher immédiat, sans laisser passer le temps. */
async function toucherTout(montage: Montage, libelle: string): Promise<void> {
  bouton(montage.racine, libelle).click();
  await montage.fixture.whenStable();
}

function sessionEnregistree(stockage: Stockage): SessionChrono {
  const session = stockage.lire<SessionChrono | null>(
    CLE_SESSION_CHRONO,
    null,
    (valeur): valeur is SessionChrono | null => valeur === null || estSessionChrono(valeur),
  );
  if (session === null) {
    throw new Error('Aucune session enregistrée');
  }
  return session;
}

/** Les chiffres d'un temps affiché : « 1,23 », « 10,00 »… */
const UN_TEMPS = /\d+,\d\d/;

describe('PartieChronoComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  describe('passage du téléphone', () => {
    it('invite à passer le téléphone, avec la cible, sans rien à lancer avant « C’est moi »', async () => {
      const montage = await monter(auTourDeBruno());
      const { racine } = montage;

      expect(titre(racine)).toBe('Passe le téléphone à Bruno');
      expect(texte(racine, 'manche')).toBe('Manche 1 sur 3');
      expect(texte(racine, 'consigne-passage')).toContain('la cible de la manche est 10 secondes');
      expect(aUnBouton(racine, 'Partir')).toBe(false);

      await toucher(montage, 'C’est moi');
      expect(titre(racine)).toBe('À toi, Bruno');
      expect(texte(racine, 'cible')).toBe('Cible : 10 secondes');
      expect(aUnBouton(racine, 'Partir')).toBe(true);
    });

    it('ignore un toucher dans la demi-seconde qui suit l’arrivée de l’écran', async () => {
      const montage = await monter(auTourDeBruno());
      await toucherTout(montage, 'C’est moi');
      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');

      await toucher(montage, 'C’est moi');
      await toucherTout(montage, 'Partir');
      expect(aUnBouton(montage.racine, 'Stop')).toBe(false);
      expect(sessionEnregistree(montage.stockage).etape.phase).toBe('essai');
    });
  });

  describe('l’essai', () => {
    it('montre le chrono qui tourne pendant 3 secondes, puis le cache', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      const { racine } = montage;
      await toucher(montage, 'Partir');

      expect(texte(racine, 'cadran')).toBe('0,00 s');
      await montage.attendre(1_500);
      expect(texte(racine, 'cadran')).toBe('1,50 s');
      await montage.attendre(1_490);
      expect(texte(racine, 'cadran')).toMatch(UN_TEMPS);

      await montage.attendre(20);
      expect(texte(racine, 'cadran')).toBe('Chrono caché');
      expect(texte(racine, 'consigne-chrono')).toBe('Compte dans ta tête, en silence.');
    });

    it('avec « Sans repère » : le rappelle, puis n’affiche aucun temps dès « Partir »', async () => {
      const session = demarrerSession({ prenoms: PRENOMS, manches: 3, sansRepere: true });
      const montage = await monter(cEstMoi(session));
      const { racine } = montage;
      expect(texte(racine, 'consigne-essai')).toContain('le chrono reste caché dès le départ');

      await toucher(montage, 'Partir');
      expect(texte(racine, 'cadran')).toBe('Chrono caché');
      expect(texte(racine, 'consigne-chrono')).toBe('Compte dans ta tête, en silence.');
      expect(propre(racine.textContent)).not.toMatch(UN_TEMPS);
      const ecran = racine.innerHTML;
      for (const duree of [500, 2_000, 10_000]) {
        await montage.attendre(duree);
        expect(racine.innerHTML).toBe(ecran);
      }
      expect(vi.getTimerCount()).toBe(0);

      await toucherTout(montage, 'Stop');
      expect(sessionEnregistree(montage.stockage).temps[0]).toBe(1_250);
    });

    it('ne laisse plus rien deviner du temps une fois le chrono caché', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');
      await montage.attendre(3_100);
      const ecran = montage.racine.innerHTML;

      expect(propre(montage.racine.textContent)).not.toMatch(UN_TEMPS);
      for (const duree of [1_000, 5_000, 30_000]) {
        await montage.attendre(duree);
        expect(montage.racine.innerHTML).toBe(ecran);
      }
      expect(vi.getTimerCount()).toBe(0);
    });

    it('prend « Stop » à tout moment, même juste après « Partir »', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');
      await toucherTout(montage, 'Stop');

      const session = sessionEnregistree(montage.stockage);
      expect(session.temps).toEqual([962, 0, null]);
      expect(titre(montage.racine)).toBe('Passe le téléphone à Chloé');
    });

    it('pose le focus sur « Stop » dès « Partir », le titre restant lu avec le bouton', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');

      const stop = element<HTMLButtonElement>(montage.racine, 'bouton-stop');
      expect(document.activeElement).toBe(stop);
      const description = (stop.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => propre(document.getElementById(id)?.textContent))
        .join(' ');
      expect(description).toBe('À toi, Bruno Cible : 10 secondes');
    });

    it('ne déplace pas le focus quand le chrono se cache', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');
      await montage.attendre(3_100);

      expect(texte(montage.racine, 'cadran')).toBe('Chrono caché');
      expect(document.activeElement).toBe(element(montage.racine, 'bouton-stop'));
    });

    it('ignore la répétition automatique d’une touche sur « Stop », pas un vrai appui', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');
      const stop = element<HTMLButtonElement>(montage.racine, 'bouton-stop');

      for (const key of ['Enter', ' ']) {
        const repetition = new KeyboardEvent('keydown', {
          key,
          repeat: true,
          bubbles: true,
          cancelable: true,
        });
        stop.dispatchEvent(repetition);
        expect(repetition.defaultPrevented).toBe(true);
      }
      const appui = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      stop.dispatchEvent(appui);
      expect(appui.defaultPrevented).toBe(false);

      await toucherTout(montage, 'Stop');
      expect(sessionEnregistree(montage.stockage).temps).toEqual([962, 0, null]);
    });

    it('retient le temps au « Stop », claque, vibre et passe le téléphone, sans rien dire du temps', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');
      await montage.attendre(10_410);
      await toucherTout(montage, 'Stop');

      expect(sessionEnregistree(montage.stockage).temps).toEqual([962, 1_041, null]);
      expect(montage.sons).toEqual([sonDuMoment('stop', true)]);
      expect(montage.vibrations).toEqual([motifDeVibration('stop', true)]);
      expect(titre(montage.racine)).toBe('Passe le téléphone à Chloé');
      expect(propre(montage.racine.textContent)).not.toMatch(UN_TEMPS);
    });

    it('reste silencieux et immobile quand sons et vibrations sont coupés', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()), {
        sonsActifs: false,
        vibrationsActives: false,
      });
      await toucher(montage, 'Partir');
      await toucher(montage, 'Stop');

      expect(montage.sons).toEqual([]);
      expect(montage.vibrations).toEqual([]);
    });

    it('annule l’essai coupé par un rechargement, le dit, et le fait recommencer', async () => {
      const montage = await monter(partir(cEstMoi(auTourDeBruno()), DEBUT - 4_000));
      const { racine } = montage;

      expect(titre(racine)).toBe('À toi, Bruno');
      expect(texte(racine, 'essai-interrompu')).toBe(
        'L’essai a été coupé avant « Stop » : il est annulé. Recommence-le depuis le début.',
      );
      expect(aUnBouton(racine, 'Stop')).toBe(false);
      expect(sessionEnregistree(montage.stockage).etape).toEqual({
        phase: 'essai',
        interrompu: true,
      });

      await toucher(montage, 'Partir');
      expect(absent(racine, 'essai-interrompu')).toBe(true);
      expect(texte(racine, 'cadran')).toBe('0,00 s');
      await montage.attendre(10_000);
      await toucherTout(montage, 'Stop');
      expect(sessionEnregistree(montage.stockage).temps).toEqual([962, 1_000, null]);
    });

    it('annule aussi l’essai coupé en quittant l’écran sans recharger la page', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');
      await montage.attendre(3_000);
      montage.fixture.destroy();

      // Le store survit à la navigation : l’écran repris le retrouve tel quel.
      const reprise = TestBed.createComponent(PartieChronoComponent);
      reprise.autoDetectChanges();
      await reprise.whenStable();
      const racine = reprise.nativeElement as HTMLElement;

      expect(titre(racine)).toBe('À toi, Bruno');
      expect(texte(racine, 'essai-interrompu')).toBe(
        'L’essai a été coupé avant « Stop » : il est annulé. Recommence-le depuis le début.',
      );
      expect(aUnBouton(racine, 'Stop')).toBe(false);
      expect(sessionEnregistree(montage.stockage).etape).toEqual({
        phase: 'essai',
        interrompu: true,
      });
    });
  });

  describe('confirmation « Abandonner la partie » pendant un essai', () => {
    const MESSAGE =
      'L’essai a été coupé avant « Stop » : il est annulé. Recommence-le depuis le début.';

    it('annule l’essai dès que la confirmation s’ouvre : « Continuer la partie » le fait recommencer', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      const { racine } = montage;
      await toucher(montage, 'Partir');
      await montage.attendre(4_000);

      await toucherTout(montage, 'Abandonner la partie');
      expect(sessionEnregistree(montage.stockage).etape).toEqual({
        phase: 'essai',
        interrompu: true,
      });

      await montage.attendre(6_000);
      await toucherTout(montage, 'Continuer la partie');

      expect(titre(racine)).toBe('À toi, Bruno');
      expect(texte(racine, 'essai-interrompu')).toBe(MESSAGE);
      expect(aUnBouton(racine, 'Stop')).toBe(false);
      expect(sessionEnregistree(montage.stockage).temps).toEqual([962, null, null]);
    });

    it('ne change rien avant « Partir »', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      const avant = sessionEnregistree(montage.stockage);

      await toucherTout(montage, 'Abandonner la partie');
      await toucherTout(montage, 'Continuer la partie');

      expect(sessionEnregistree(montage.stockage)).toEqual(avant);
      expect(absent(montage.racine, 'essai-interrompu')).toBe(true);
    });
  });

  describe('écran caché pendant un essai', () => {
    const MESSAGE =
      'L’essai a été coupé avant « Stop » : il est annulé. Recommence-le depuis le début.';

    /** Le téléphone verrouillé, un appel ou une autre appli : la page passe à `hidden`. */
    async function cacherLaPage(
      montage: Montage,
      etat: 'hidden' | 'visible' = 'hidden',
    ): Promise<void> {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => etat });
      document.dispatchEvent(new Event('visibilitychange'));
      await montage.fixture.whenStable();
    }

    afterEach(() => {
      // Rend au document sa propre visibilité.
      Reflect.deleteProperty(document, 'visibilityState');
    });

    it('annule l’essai quand la page passe en arrière-plan, le dit au retour et le fait recommencer', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      const { racine } = montage;
      await toucher(montage, 'Partir');
      await montage.attendre(4_000);
      expect(texte(racine, 'cadran')).toBe('Chrono caché');

      await cacherLaPage(montage);
      await montage.attendre(30_000);
      await cacherLaPage(montage, 'visible');

      expect(titre(racine)).toBe('À toi, Bruno');
      expect(texte(racine, 'essai-interrompu')).toBe(MESSAGE);
      expect(aUnBouton(racine, 'Stop')).toBe(false);
      expect(sessionEnregistree(montage.stockage).etape).toEqual({
        phase: 'essai',
        interrompu: true,
      });

      await toucher(montage, 'Partir');
      await montage.attendre(10_000);
      await toucherTout(montage, 'Stop');
      expect(sessionEnregistree(montage.stockage).temps).toEqual([962, 1_000, null]);
    });

    it('ne change rien quand la page redevient visible pendant un essai', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');
      const avant = sessionEnregistree(montage.stockage);

      await cacherLaPage(montage, 'visible');

      expect(sessionEnregistree(montage.stockage)).toEqual(avant);
      expect(aUnBouton(montage.racine, 'Stop')).toBe(true);
    });

    it('ne change rien avant « Partir »', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      const avant = sessionEnregistree(montage.stockage);

      await cacherLaPage(montage);

      expect(sessionEnregistree(montage.stockage)).toEqual(avant);
      expect(absent(montage.racine, 'essai-interrompu')).toBe(true);
      expect(aUnBouton(montage.racine, 'Partir')).toBe(true);
    });

    it('ne change rien après « Stop »', async () => {
      const montage = await monter(cEstMoi(auTourDeBruno()));
      await toucher(montage, 'Partir');
      await toucher(montage, 'Stop');
      const avant = sessionEnregistree(montage.stockage);

      await cacherLaPage(montage);

      expect(sessionEnregistree(montage.stockage)).toEqual(avant);
      expect(titre(montage.racine)).toBe('Passe le téléphone à Chloé');
    });

    it('n’écoute plus la page une fois l’écran détruit', async () => {
      const ajoutes: EventListenerOrEventListenerObject[] = [];
      const retires: EventListenerOrEventListenerObject[] = [];
      const ajouter = vi.spyOn(document, 'addEventListener');
      const retirer = vi.spyOn(document, 'removeEventListener');
      const montage = await monter(cEstMoi(auTourDeBruno()));
      for (const [type, ecouteur] of ajouter.mock.calls) {
        if (type === 'visibilitychange' && ecouteur !== null) ajoutes.push(ecouteur);
      }
      montage.fixture.destroy();
      for (const [type, ecouteur] of retirer.mock.calls) {
        if (type === 'visibilitychange' && ecouteur !== null) retires.push(ecouteur);
      }
      ajouter.mockRestore();
      retirer.mockRestore();

      expect(ajoutes.length).toBeGreaterThan(0);
      expect(retires).toEqual(expect.arrayContaining(ajoutes));
    });
  });

  describe('révélation et fin', () => {
    it('révèle la manche après le dernier essai, avec le signal de fin et une vibration', async () => {
      const montage = await monter(cEstMoi(auTourDeChloe()));
      const { racine } = montage;
      await toucher(montage, 'Partir');
      await montage.attendre(10_080);
      await toucherTout(montage, 'Stop');

      expect(titre(racine)).toBe('Chloé remporte la manche');
      expect(texte(racine, 'texte-revelation')).toBe('Au plus près de 10 secondes.');
      expect(elements(racine, 'resultat-manche').map(lu)).toEqual([
        'Chloé Rang 1 10,08 s, à 0,08 s de la cible +3 points',
        'Alice Rang 2 9,62 s, à 0,38 s de la cible +2 points',
        'Bruno Rang 3 10,41 s, à 0,41 s de la cible +1 point',
      ]);
      expect(texte(racine, 'suite-revelation')).toBe('Manche suivante, cible 15 secondes.');
      expect(montage.sons).toEqual([sonDuMoment('stop', true), sonDuMoment('fin', true)]);
      expect(montage.vibrations).toEqual([
        motifDeVibration('stop', true),
        motifDeVibration('revelation', true),
      ]);

      await toucher(montage, 'Manche suivante');
      expect(titre(racine)).toBe('Passe le téléphone à Alice');
      expect(texte(racine, 'manche')).toBe('Manche 2 sur 3');
    });

    it('signale un « pile »', async () => {
      const montage = await monter(cEstMoi(auTourDeChloe()));
      await toucher(montage, 'Partir');
      await montage.attendre(10_000);
      await toucherTout(montage, 'Stop');

      const ligne = elements(montage.racine, 'resultat-manche')[0];
      expect(lu(ligne)).toBe('Chloé Rang 1 Pile 10,00 s, pile sur la cible +6 points');
    });

    it('avec « Sans dépasser » : rappelle l’option, et signale « Dépassé » sans rang ni point', async () => {
      const sansDepasser = (): SessionChrono =>
        demarrerSession({ prenoms: PRENOMS, manches: 3, sansDepasser: true });
      const auTourDeChloeSansDepasser = essai(essai(sansDepasser(), 9_800), 10_050);
      const montage = await monter(cEstMoi(auTourDeChloeSansDepasser));
      const { racine } = montage;
      expect(racine.textContent).toContain('à 10 secondes, sans dépasser.');

      await toucher(montage, 'Partir');
      await montage.attendre(9_500);
      await toucherTout(montage, 'Stop');

      expect(titre(racine)).toBe('Alice remporte la manche');
      expect(texte(racine, 'texte-revelation')).toBe('Au plus près de 10 secondes, sans dépasser.');
      expect(elements(racine, 'resultat-manche').map(lu)).toEqual([
        'Alice Rang 1 9,80 s, à 0,20 s de la cible +3 points',
        'Chloé Rang 2 9,50 s, à 0,50 s de la cible +2 points',
        'Bruno Dépassé 10,05 s, à 0,05 s de la cible 0 point',
      ]);
      expect(elements(racine, 'depasse')).toHaveLength(1);
    });

    it('avec « Sans dépasser », si tout le monde dépasse, personne ne remporte la manche', async () => {
      const session = demarrerSession({ prenoms: PRENOMS, manches: 3, sansDepasser: true });
      const montage = await monter(essai(essai(essai(session, 10_100), 10_200), 10_300));

      expect(titre(montage.racine)).toBe('Personne ne remporte la manche');
      expect(elements(montage.racine, 'depasse')).toHaveLength(3);
    });

    it('donne les points au classement une seule fois, et la partie à l’historique', async () => {
      const montage = await monter(auDernierBilan());
      await toucher(montage, 'Voir les résultats');

      expect(texte(montage.racine, 'titre-fin')).toBe('Chloé gagne la partie');
      expect(montage.racine.textContent).not.toContain('classement');
      const classement = TestBed.inject(ScoresService).classement();
      expect(classement.map(({ prenom, points }) => ({ prenom, points }))).toEqual([
        { prenom: 'Chloé', points: 9 },
        { prenom: 'Bruno', points: 6 },
        { prenom: 'Alice', points: 3 },
      ]);
      const historique = montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique).toHaveLength(1);
      expect(historique[0].jeu).toBe('le-chrono');
      expect(elements(montage.racine, 'resultat-joueur').map(lu)).toEqual([
        'Chloé aucun « pile » +9 points',
        'Bruno aucun « pile » +6 points',
        'Alice aucun « pile » +3 points',
      ]);
    });

    it('sonne le signal de fin une seule fois, quand la partie se termine', async () => {
      const montage = await monter(auDernierBilan());
      expect(montage.sons).toEqual([]);

      await toucher(montage, 'Voir les résultats');
      expect(texte(montage.racine, 'titre-fin')).toBe('Chloé gagne la partie');
      expect(montage.sons).toEqual([sonDuMoment('fin', true)]);
    });

    it('ne rejoue pas le signal de fin en réaffichant une partie déjà finie', async () => {
      const premier = await monter(auDernierBilan());
      await toucher(premier, 'Voir les résultats');
      const partieFinie = sessionEnregistree(premier.stockage);
      premier.fixture.destroy();
      TestBed.resetTestingModule();

      const second = await monter(partieFinie);
      expect(texte(second.racine, 'titre-fin')).toBe('Chloé gagne la partie');
      expect(second.sons).toEqual([]);
    });

    it('reste silencieux à la fin quand les sons sont coupés', async () => {
      const montage = await monter(auDernierBilan(), { sonsActifs: false });
      await toucher(montage, 'Voir les résultats');

      expect(texte(montage.racine, 'titre-fin')).toBe('Chloé gagne la partie');
      expect(montage.sons).toEqual([]);
    });

    it('ignore « Retour à l’accueil » touché aussitôt après « Voir les résultats »', async () => {
      const montage = await monter(auDernierBilan());
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await toucher(montage, 'Voir les résultats');

      // Le second toucher d'un double toucher tombe sur le bouton du dessous, au même instant.
      await toucherTout(montage, 'Retour à l’accueil');

      expect(texte(montage.racine, 'titre-fin')).toBe('Chloé gagne la partie');
      expect(naviguer).not.toHaveBeenCalled();
      expect(sessionEnregistree(montage.stockage).etape.phase).toBe('fin');

      await toucher(montage, 'Retour à l’accueil');

      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(() => sessionEnregistree(montage.stockage)).toThrow('Aucune session enregistrée');
    });
  });
});
