import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { HORLOGE } from '../../core/horloge.token';
import { CLE_PLUS_TARD, DUREE_PLUS_TARD_EN_MS } from '../../core/installation/installation';
import { InstallationService } from '../../core/installation/installation.service';
import { creerStockageEnMemoire, type Stockage } from '../../core/stockage/stockage';
import { StockageService } from '../../core/stockage/stockage.service';
import { AppComponent } from '../../app.component';
import { AccueilComponent } from '../accueil.component';
import { InstallationComponent } from './installation.component';

const MAINTENANT = Date.UTC(2026, 11, 24, 20, 0);
const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

const estNombre = (valeur: unknown): valeur is number => typeof valeur === 'number';

function simulerLeNavigateur(reglages: { userAgent?: string; autonome?: boolean }): void {
  if (reglages.userAgent !== undefined) {
    Object.defineProperty(navigator, 'userAgent', {
      value: reglages.userAgent,
      configurable: true,
    });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
  }
  const autonome = reglages.autonome ?? false;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (requete: string) => ({
      matches: autonome && requete === '(display-mode: standalone)',
      media: requete,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
}

/** Le navigateur annonce que l'appli peut s'installer, comme Chrome sur Android. */
function signalerInstallable(): string[] {
  const invites: string[] = [];
  window.dispatchEvent(
    Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: () => {
        invites.push('invite');
        return Promise.resolve();
      },
      userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
    }),
  );
  return invites;
}

describe('InstallationComponent', () => {
  let stockage: Stockage;
  let racine: HTMLElement;
  let maintenant = MAINTENANT;

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'userAgent');
    Reflect.deleteProperty(navigator, 'maxTouchPoints');
    Reflect.deleteProperty(window, 'matchMedia');
    TestBed.resetTestingModule();
    maintenant = MAINTENANT;
  });

  async function afficher(
    composant: Type<unknown> = InstallationComponent,
    reglages: Readonly<Record<string, unknown>> = {},
    avantAffichage: () => void = () => undefined,
  ): Promise<() => Promise<void>> {
    stockage = creerStockageEnMemoire();
    for (const [cle, valeur] of Object.entries(reglages)) {
      stockage.ecrire(cle, valeur);
    }
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StockageService, useValue: stockage },
        { provide: HORLOGE, useValue: () => maintenant },
      ],
    });
    // Comme dans l'application, le service écoute le navigateur avant l'affichage de l'accueil.
    TestBed.inject(InstallationService);
    avantAffichage();
    const fixture = TestBed.createComponent(composant);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    return () => fixture.whenStable();
  }

  const carte = (): HTMLElement | null =>
    racine.querySelector('[data-testid="carte-installation"]');

  const bouton = (libelle: string): HTMLButtonElement | undefined =>
    Array.from(racine.querySelectorAll('button')).find(
      (candidat) => candidat.textContent?.trim() === libelle,
    );

  it('ne montre rien sur un appareil sans invite d’installation', async () => {
    simulerLeNavigateur({});
    await afficher();

    expect(carte()).toBeNull();
  });

  it('propose « Installer » et « Plus tard » quand le navigateur permet l’installation', async () => {
    simulerLeNavigateur({});
    await afficher(InstallationComponent, {}, () => signalerInstallable());

    expect(carte()?.textContent).toContain('Installer La Veillée sur ton téléphone');
    expect(bouton('Installer')).toBeDefined();
    expect(bouton('Plus tard')).toBeDefined();
  });

  it('apparaît aussi quand le navigateur annonce l’installation après l’affichage', async () => {
    simulerLeNavigateur({});
    const stabiliser = await afficher();
    expect(carte()).toBeNull();

    signalerInstallable();
    await stabiliser();

    expect(bouton('Installer')).toBeDefined();
  });

  it('ouvre l’invite du navigateur au toucher de « Installer », puis se range', async () => {
    simulerLeNavigateur({});
    let invites: string[] = [];
    const stabiliser = await afficher(InstallationComponent, {}, () => {
      invites = signalerInstallable();
    });

    bouton('Installer')?.click();
    await stabiliser();

    expect(invites).toEqual(['invite']);
    expect(carte()).toBeNull();
  });

  it('se range au toucher de « Plus tard » et le mémorise sur l’appareil', async () => {
    simulerLeNavigateur({});
    const stabiliser = await afficher(InstallationComponent, {}, () => signalerInstallable());

    bouton('Plus tard')?.click();
    await stabiliser();

    expect(carte()).toBeNull();
    expect(stockage.lire(CLE_PLUS_TARD, null, estNombre)).toBe(MAINTENANT);
  });

  it('reste rangée pendant 30 jours après « Plus tard », puis revient', async () => {
    simulerLeNavigateur({});
    maintenant = MAINTENANT + DUREE_PLUS_TARD_EN_MS - 1;
    await afficher(InstallationComponent, { [CLE_PLUS_TARD]: MAINTENANT }, () =>
      signalerInstallable(),
    );
    expect(carte()).toBeNull();

    TestBed.resetTestingModule();
    maintenant = MAINTENANT + DUREE_PLUS_TARD_EN_MS;
    await afficher(InstallationComponent, { [CLE_PLUS_TARD]: MAINTENANT }, () =>
      signalerInstallable(),
    );
    expect(bouton('Installer')).toBeDefined();
  });

  it('explique le bouton Partager sur iPhone, sans bouton « Installer »', async () => {
    simulerLeNavigateur({ userAgent: IPHONE_SAFARI });
    await afficher();

    const texte = carte()?.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(texte).toContain('Installer La Veillée sur ton téléphone');
    expect(texte).toContain('Touche le bouton Partager');
    expect(texte).toContain('Sur l’écran d’accueil');
    expect(carte()?.querySelectorAll('ol > li')).toHaveLength(2);
    expect(bouton('Installer')).toBeUndefined();
    expect(bouton('Plus tard')).toBeDefined();
  });

  it('ne montre rien quand l’appli est déjà installée sur l’écran d’accueil', async () => {
    simulerLeNavigateur({ userAgent: IPHONE_SAFARI, autonome: true });
    await afficher(InstallationComponent, {}, () => signalerInstallable());

    expect(carte()).toBeNull();
  });

  it('écoute le navigateur dès l’ouverture de l’application, avant l’accueil', async () => {
    simulerLeNavigateur({});
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StockageService, useValue: creerStockageEnMemoire() },
      ],
    });
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();

    signalerInstallable();

    expect(TestBed.inject(InstallationService).carte()).toBe('invite');
  });

  describe('sur l’accueil, le focus après le rangement de la carte', () => {
    const titreJeux = (): HTMLElement | null => racine.querySelector<HTMLElement>('#titre-jeux');

    it('va au titre « Les jeux » après « Plus tard »', async () => {
      simulerLeNavigateur({});
      const stabiliser = await afficher(AccueilComponent, {}, () => signalerInstallable());
      const plusTard = bouton('Plus tard');
      plusTard?.focus();

      plusTard?.click();
      await stabiliser();

      expect(carte()).toBeNull();
      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement).toBe(titreJeux());
    });

    it('va au titre « Les jeux » après « Installer »', async () => {
      simulerLeNavigateur({});
      const stabiliser = await afficher(AccueilComponent, {}, () => signalerInstallable());
      const installer = bouton('Installer');
      installer?.focus();

      installer?.click();
      await stabiliser();

      expect(carte()).toBeNull();
      expect(document.activeElement).toBe(titreJeux());
    });
  });

  it('s’affiche sur l’accueil', async () => {
    simulerLeNavigateur({});
    await afficher(AccueilComponent, {}, () => signalerInstallable());

    expect(carte()?.textContent).toContain('Installer La Veillée sur ton téléphone');
  });
});
