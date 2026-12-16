import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { VeilleService } from './veille.service';

type Demander = (type: 'screen') => Promise<Pick<WakeLockSentinel, 'release'>>;

function installerVerrou(demander: Demander): void {
  Object.defineProperty(navigator, 'wakeLock', {
    value: { request: demander },
    configurable: true,
  });
}

function rendreLaPage(visibilite: DocumentVisibilityState): void {
  Object.defineProperty(document, 'visibilityState', { value: visibilite, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

/** Laisse passer les promesses en attente : la demande de verrou est asynchrone. */
const laisserPasser = (): Promise<void> => new Promise((resoudre) => setTimeout(resoudre));

/** Un navigateur qui accorde chaque verrou, et note demandes et relâchements dans l'ordre. */
function navigateurQuiAccorde(): readonly string[] {
  const journal: string[] = [];
  installerVerrou((type) => {
    journal.push(`demande ${type}`);
    return Promise.resolve({
      release: () => {
        journal.push('relâche');
        return Promise.resolve();
      },
    });
  });
  return journal;
}

describe('VeilleService', () => {
  afterEach(() => {
    TestBed.inject(VeilleService).desactiver();
    Reflect.deleteProperty(navigator, 'wakeLock');
    Reflect.deleteProperty(document, 'visibilityState');
    TestBed.resetTestingModule();
  });

  it('demande au navigateur de garder l’écran allumé', async () => {
    const journal = navigateurQuiAccorde();

    TestBed.inject(VeilleService).activer();
    await laisserPasser();

    expect(journal).toEqual(['demande screen']);
  });

  it('ne redemande pas quand la veille est déjà empêchée', async () => {
    const journal = navigateurQuiAccorde();
    const service = TestBed.inject(VeilleService);

    service.activer();
    service.activer();
    await laisserPasser();

    expect(journal).toEqual(['demande screen']);
  });

  it('relâche la demande quand on la désactive', async () => {
    const journal = navigateurQuiAccorde();
    const service = TestBed.inject(VeilleService);

    service.activer();
    await laisserPasser();
    service.desactiver();
    await laisserPasser();

    expect(journal).toEqual(['demande screen', 'relâche']);
  });

  it('relâche aussitôt un verrou accordé après la désactivation', async () => {
    const journal = navigateurQuiAccorde();
    const service = TestBed.inject(VeilleService);

    service.activer();
    service.desactiver();
    await laisserPasser();

    expect(journal).toEqual(['demande screen', 'relâche']);
  });

  it('refait la demande quand l’onglet repasse au premier plan', async () => {
    const journal = navigateurQuiAccorde();
    TestBed.inject(VeilleService).activer();
    await laisserPasser();

    rendreLaPage('hidden');
    await laisserPasser();
    expect(journal).toEqual(['demande screen']);

    rendreLaPage('visible');
    await laisserPasser();
    expect(journal).toEqual(['demande screen', 'demande screen']);
  });

  it('ne redemande rien au retour de l’onglet une fois désactivée', async () => {
    const journal = navigateurQuiAccorde();
    const service = TestBed.inject(VeilleService);
    service.activer();
    await laisserPasser();
    service.desactiver();
    await laisserPasser();

    rendreLaPage('visible');
    await laisserPasser();

    expect(journal).toEqual(['demande screen', 'relâche']);
  });

  it('ne fait rien et ne casse rien sur un appareil qui ne connaît pas cette fonction', async () => {
    const service = TestBed.inject(VeilleService);

    expect(() => service.activer()).not.toThrow();
    await laisserPasser();
    expect(() => service.desactiver()).not.toThrow();
  });

  it('ne casse rien quand le navigateur refuse, puis retente au retour de l’onglet', async () => {
    let demandes = 0;
    installerVerrou(() => {
      demandes += 1;
      return Promise.reject(new Error('batterie faible'));
    });
    const service = TestBed.inject(VeilleService);

    expect(() => service.activer()).not.toThrow();
    await laisserPasser();
    rendreLaPage('visible');
    await laisserPasser();

    expect(demandes).toBe(2);
    expect(() => service.desactiver()).not.toThrow();
  });

  it('ne casse rien quand le relâchement échoue', async () => {
    installerVerrou(() =>
      Promise.resolve({ release: () => Promise.reject(new Error('déjà relâché')) }),
    );
    const service = TestBed.inject(VeilleService);
    service.activer();
    await laisserPasser();

    expect(() => service.desactiver()).not.toThrow();
    await laisserPasser();
  });
});
