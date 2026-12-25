import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DemoEchecsComponent } from './demo-echecs.component';
import { ecrireDemo } from './demo';
import { POSITION_DE_DEPART } from './echiquier';

const DEMO = ecrireDemo({
  camps: { blancs: ['Léa', 'Tom'], noirs: ['Bruno'] },
  position: POSITION_DE_DEPART,
  marquees: ['a1'],
  etapes: [
    {
      joueur: null,
      texte: 'On commence.',
      telephone: 'Le téléphone attend.',
      secrets: { blancs: 'les tours', noirs: 'les fous' },
    },
    { joueur: 'Tom', coup: ['e2', 'e4'], cases: ['d5'], texte: 'Un pion avance.' },
    { joueur: 'Bruno', coup: ['d7', 'd5'], texte: 'Un autre lui répond.' },
  ],
});

const arrete = (affichage: string) => ({ affichage, enMarche: false, alerte: false });

/** Une démo avec une pendule : le temps de chaque camp, à chaque étape. */
const AVEC_TEMPS = ecrireDemo({
  camps: { blancs: ['Léa'], noirs: ['Bruno'] },
  position: POSITION_DE_DEPART,
  etapes: [
    {
      joueur: null,
      texte: 'Le téléphone est posé.',
      temps: { blancs: arrete('15:00'), noirs: arrete('5:00') },
    },
    {
      joueur: 'Léa',
      coup: ['e2', 'e4'],
      texte: 'Léa joue.',
      temps: {
        blancs: { affichage: '14:52', enMarche: true, alerte: false },
        noirs: arrete('5:00'),
      },
    },
    {
      joueur: 'Bruno',
      texte: 'Bruno traîne.',
      temps: {
        blancs: arrete('14:50'),
        noirs: { affichage: '9,0', enMarche: true, alerte: true },
      },
    },
  ],
});

interface Montage {
  readonly fixture: ComponentFixture<DemoEchecsComponent>;
  readonly racine: HTMLElement;
}

async function monter(ouvrir = true, demo = DEMO): Promise<Montage> {
  const fixture = TestBed.createComponent(DemoEchecsComponent);
  fixture.componentRef.setInput('demo', demo);
  await fixture.whenStable();
  const racine = fixture.nativeElement as HTMLElement;
  if (ouvrir) {
    const volet = racine.querySelector('details')!;
    volet.open = true;
    volet.dispatchEvent(new Event('toggle'));
    await fixture.whenStable();
  }
  return { fixture, racine };
}

const texte = (racine: HTMLElement, repere: string): string =>
  racine.querySelector(`[data-testid="${repere}"]`)?.textContent.trim().replace(/\s+/g, ' ') ?? '';
const bouton = (racine: HTMLElement, repere: string): HTMLButtonElement =>
  racine.querySelector<HTMLButtonElement>(`[data-testid="${repere}"]`)!;

async function toucher({ fixture, racine }: Montage, repere: string): Promise<void> {
  bouton(racine, repere).click();
  await fixture.whenStable();
}

describe('DemoEchecsComponent', () => {
  // jsdom ne sait pas défiler.
  const defiler = vi.fn();
  beforeEach(() => {
    defiler.mockClear();
    Element.prototype.scrollIntoView = defiler;
  });

  it('vient en haut de l’écran à l’ouverture, et seulement là', async () => {
    const montage = await monter(false);
    expect(defiler).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    const ouvert = await monter();
    expect(defiler).toHaveBeenCalledTimes(1);
    await toucher(ouvert, 'demo-suivant');
    expect(defiler).toHaveBeenCalledTimes(1);
    expect(montage.racine.querySelector('details')!.open).toBe(false);
  });

  it('met les boutons juste sous l’échiquier, le texte après', async () => {
    const { racine } = await monter();
    const reperes = [...racine.querySelectorAll('[data-testid]')].map((e) =>
      e.getAttribute('data-testid'),
    );
    const ordre = ['demo-blancs', 'demo-etape', 'demo-precedent', 'demo-suivant', 'demo-texte'];
    expect(reperes.filter((repere) => ordre.includes(repere!))).toEqual(ordre);
  });

  it('est replié, sans rien dessiner, jusqu’à ce qu’on l’ouvre', async () => {
    const { racine } = await monter(false);
    expect(racine.querySelector('details')!.open).toBe(false);
    expect(racine.querySelector('summary')!.textContent.trim()).toBe('Voir une démo');
    expect(racine.querySelector('svg.echiquier')).toBeNull();
  });

  it('montre l’échiquier, la première étape et ce que fait le téléphone', async () => {
    const { racine } = await monter();
    expect(racine.querySelectorAll('[data-testid="piece"]')).toHaveLength(32);
    expect(texte(racine, 'demo-etape')).toBe('Étape 1 sur 3');
    expect(texte(racine, 'demo-texte')).toContain('On commence.');
    expect(texte(racine, 'demo-telephone')).toBe('Le téléphone attend.');
    expect(texte(racine, 'demo-blancs')).toContain('les tours');
    expect(texte(racine, 'demo-noirs')).toContain('les fous');
    expect(racine.querySelectorAll('[data-testid="marque"]')).toHaveLength(1);
  });

  it('avance et recule d’un toucher, et montre qui joue', async () => {
    const montage = await monter();
    const { racine } = montage;
    await toucher(montage, 'demo-suivant');
    expect(texte(racine, 'demo-etape')).toBe('Étape 2 sur 3');
    expect(texte(racine, 'demo-blancs')).toContain('Tom joue');
    expect(texte(racine, 'demo-noirs')).not.toContain('joue');
    expect(racine.querySelector('[data-testid="demo-telephone"]')).toBeNull();
    // La case de départ, celle d'arrivée et la case en plus.
    expect(racine.querySelectorAll('[data-testid="case-montree"]')).toHaveLength(3);

    await toucher(montage, 'demo-suivant');
    expect(texte(racine, 'demo-noirs')).toContain('Bruno joue');
    await toucher(montage, 'demo-precedent');
    expect(texte(racine, 'demo-etape')).toBe('Étape 2 sur 3');
  });

  it('dit le coup et la position à qui ne voit pas l’échiquier', async () => {
    const montage = await monter();
    await toucher(montage, 'demo-suivant');
    const echiquier = montage.racine.querySelector('svg.echiquier')!;
    expect(echiquier.getAttribute('role')).toBe('img');
    expect(echiquier.getAttribute('aria-label')).toBe('Échiquier. Le pion blanc va de e2 à e4.');
    const position = montage.racine.querySelector(
      `#${echiquier.getAttribute('aria-describedby')!}`,
    )!;
    expect(position.textContent).toContain('roi e1');
    expect(
      montage.racine.querySelector('[data-testid="demo-texte"]')!.getAttribute('aria-live'),
    ).toBe('polite');
  });

  it('au bout, propose de recommencer sur le même bouton, qui garde le focus', async () => {
    const montage = await monter();
    const { racine } = montage;
    const suivant = bouton(racine, 'demo-suivant');
    suivant.focus();
    await toucher(montage, 'demo-suivant');
    await toucher(montage, 'demo-suivant');
    expect(bouton(racine, 'demo-suivant')).toBe(suivant);
    expect(suivant.textContent.trim()).toBe('Revoir');
    await toucher(montage, 'demo-suivant');
    expect(texte(racine, 'demo-etape')).toBe('Étape 1 sur 3');
    expect(suivant.textContent.trim()).toBe('Suivant');
  });

  it('ne recule pas avant la première étape, sans perdre le focus', async () => {
    const montage = await monter();
    const precedent = bouton(montage.racine, 'demo-precedent');
    expect(precedent.disabled).toBe(false);
    expect(precedent.getAttribute('aria-disabled')).toBe('true');
    await toucher(montage, 'demo-precedent');
    expect(texte(montage.racine, 'demo-etape')).toBe('Étape 1 sur 3');
  });

  it('n’anime que la pièce qui vient de jouer, et seulement en avançant', async () => {
    const montage = await monter();
    const animees = () =>
      montage.racine.querySelectorAll('[data-testid="piece"].piece--glisse').length;
    expect(animees()).toBe(0);
    await toucher(montage, 'demo-suivant');
    expect(animees()).toBe(1);
    await toucher(montage, 'demo-suivant');
    await toucher(montage, 'demo-precedent');
    expect(animees()).toBe(0);
  });

  describe('avec une pendule', () => {
    const temps = (racine: HTMLElement, camp: 'blancs' | 'noirs'): HTMLElement =>
      racine.querySelector<HTMLElement>(
        `[data-testid="demo-${camp}"] [data-testid="demo-temps-${camp}"]`,
      )!;

    it('ne montre aucun temps quand la démo n’en donne pas', async () => {
      const montage = await monter();
      await toucher(montage, 'demo-suivant');
      expect(montage.racine.querySelector('[data-testid^="demo-temps"]')).toBeNull();
      expect(texte(montage.racine, 'demo-texte')).toBe('Un pion avance.');
    });

    it('montre le temps de chaque camp près des prénoms, arrêté avant le départ', async () => {
      const { racine } = await monter(true, AVEC_TEMPS);
      expect(texte(racine, 'demo-temps-blancs')).toBe('15:00');
      expect(texte(racine, 'demo-temps-noirs')).toBe('5:00');
      for (const camp of ['blancs', 'noirs'] as const) {
        expect(temps(racine, camp).getAttribute('data-en-marche')).toBe('false');
        expect(temps(racine, camp).getAttribute('data-alerte')).toBe('false');
      }
      expect(texte(racine, 'demo-blancs')).toContain('Léa');
    });

    it('met en avant le temps qui s’écoule, et le dit d’un mot', async () => {
      const montage = await monter(true, AVEC_TEMPS);
      await toucher(montage, 'demo-suivant');
      expect(texte(montage.racine, 'demo-temps-blancs')).toBe('14:52 s’écoule');
      expect(temps(montage.racine, 'blancs').getAttribute('data-en-marche')).toBe('true');
      expect(texte(montage.racine, 'demo-temps-noirs')).toBe('5:00');
      expect(temps(montage.racine, 'noirs').getAttribute('data-en-marche')).toBe('false');
    });

    it('double le rouge de l’alerte d’un signe', async () => {
      const montage = await monter(true, AVEC_TEMPS);
      await toucher(montage, 'demo-suivant');
      await toucher(montage, 'demo-suivant');
      expect(texte(montage.racine, 'demo-temps-noirs')).toBe('! 9,0 s’écoule');
      expect(temps(montage.racine, 'noirs').getAttribute('data-alerte')).toBe('true');
      expect(texte(montage.racine, 'demo-temps-blancs')).toBe('14:50');
      expect(temps(montage.racine, 'blancs').getAttribute('data-alerte')).toBe('false');
    });

    it('dit les temps en toutes lettres, dans le texte annoncé à chaque étape', async () => {
      const montage = await monter(true, AVEC_TEMPS);
      const annonce = (): string => texte(montage.racine, 'demo-texte').replace(/\u00a0/g, ' ');
      expect(annonce()).toContain('Le téléphone est posé.');
      expect(annonce()).toContain(
        'Temps des blancs : 15:00, arrêté. Temps des noirs : 5:00, arrêté.',
      );
      await toucher(montage, 'demo-suivant');
      await toucher(montage, 'demo-suivant');
      expect(annonce()).toContain('Temps des noirs : 9,0, il s’écoule, en alerte.');
      // Le dessin des temps ne se lit pas deux fois : leur description suffit.
      for (const camp of ['blancs', 'noirs'] as const) {
        expect(temps(montage.racine, camp).getAttribute('aria-hidden')).toBe('true');
      }
      expect(montage.racine.querySelectorAll('[data-testid="demo-temps"]')).toHaveLength(1);
    });
  });
});
