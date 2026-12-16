import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { HORLOGE } from '../horloge.token';
import { creerStockageEnMemoire } from '../stockage/stockage';
import { StockageService } from '../stockage/stockage.service';
import { CLE_PLUS_TARD } from './installation';
import { InstallationService } from './installation.service';

const MAINTENANT = Date.UTC(2026, 11, 24, 20, 0);

/** Le navigateur annonce que l'appli peut s'installer, comme Chrome sur Android. */
function signalerInstallable(choix: 'accepted' | 'dismissed' = 'accepted'): {
  readonly invites: string[];
  readonly evenement: Event;
} {
  const invites: string[] = [];
  const evenement = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: () => {
      invites.push('invite');
      return Promise.resolve();
    },
    userChoice: Promise.resolve({ outcome: choix, platform: 'web' }),
  });
  window.dispatchEvent(evenement);
  return { invites, evenement };
}

function creerService(): {
  service: InstallationService;
  stockage: ReturnType<typeof creerStockageEnMemoire>;
} {
  const stockage = creerStockageEnMemoire();
  TestBed.configureTestingModule({
    providers: [
      { provide: StockageService, useValue: stockage },
      { provide: HORLOGE, useValue: () => MAINTENANT },
    ],
  });
  return { service: TestBed.inject(InstallationService), stockage };
}

describe('InstallationService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('retient l’invite du navigateur au lieu de la laisser s’afficher toute seule', () => {
    const { service } = creerService();

    const { evenement } = signalerInstallable();

    expect(evenement.defaultPrevented).toBe(true);
    expect(service.carte()).toBe('invite');
  });

  it('ouvre l’invite du navigateur, une seule fois, puis range la carte', async () => {
    const { service } = creerService();
    const { invites } = signalerInstallable('accepted');

    await service.installer();
    await service.installer();

    expect(invites).toEqual(['invite']);
    expect(service.carte()).toBeNull();
  });

  it('prend un refus dans l’invite pour un « Plus tard »', async () => {
    const { service, stockage } = creerService();
    signalerInstallable('dismissed');

    await service.installer();

    expect(service.carte()).toBeNull();
    expect(stockage.lire(CLE_PLUS_TARD, null, (v): v is number => typeof v === 'number')).toBe(
      MAINTENANT,
    );
  });

  it('range la carte quand l’appli vient d’être installée', () => {
    const { service } = creerService();
    signalerInstallable();

    window.dispatchEvent(new Event('appinstalled'));

    expect(service.carte()).toBeNull();
  });

  it('ne casse rien quand le navigateur refuse d’ouvrir l’invite', async () => {
    const { service } = creerService();
    window.dispatchEvent(
      Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
        prompt: () => Promise.reject(new Error('pas de geste')),
        userChoice: new Promise(() => undefined),
      }),
    );

    await expect(service.installer()).resolves.toBeUndefined();
    expect(service.carte()).toBeNull();
  });
});
