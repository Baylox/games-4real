import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { VoixService } from '../../../core/voix/voix.service';
import { ReglesComponent } from './regles.component';
import { ecrireRegles, type ExempleDePartie } from './regles';

const REGLES = ecrireRegles({
  but: 'Démasque l’intrus.',
  etapes: ['Lis ton mot.', 'Vote.'],
  details: [
    { titre: 'Le vote', lignes: ['À égalité, on revote.'] },
    { titre: 'Les rôles', repere: 'roles', lignes: [{ nom: 'Le dindon', texte: 'Il sort.' }] },
  ],
});

const enLecture = signal(false);
const lus: (readonly string[])[] = [];
const prepares: (readonly string[])[] = [];

async function monter(
  exemple: ExempleDePartie | null = null,
  saitParler = false,
  enregistre = false,
): Promise<HTMLElement> {
  lus.length = 0;
  prepares.length = 0;
  enLecture.set(false);
  const doublure: Pick<
    VoixService,
    'peutLire' | 'estEnregistre' | 'preparer' | 'enLecture' | 'lire' | 'arreter'
  > = {
    peutLire: () => saitParler,
    estEnregistre: () => enregistre,
    preparer: (textes) => {
      prepares.push(textes);
      return Promise.resolve();
    },
    enLecture,
    lire: (textes) => {
      lus.push(textes);
      enLecture.set(true);
    },
    arreter: () => enLecture.set(false),
  };
  TestBed.configureTestingModule({
    imports: [ReglesComponent],
    providers: [{ provide: VoixService, useValue: doublure }],
  });
  const fixture = TestBed.createComponent(ReglesComponent);
  fixture.componentRef.setInput('regles', REGLES);
  fixture.componentRef.setInput('exemple', exemple);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const textes = (racine: HTMLElement, selecteur: string): string[] =>
  Array.from(racine.querySelectorAll(selecteur), (e) => e.textContent.trim());

describe('ReglesComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('replie tout, puis donne le but, les étapes, et les détails repliés dessous', async () => {
    const racine = await monter();
    const volet = racine.querySelector<HTMLDetailsElement>('[data-testid="regles"]');

    expect(volet?.open).toBe(false);
    expect(volet?.querySelector('summary')?.textContent.trim()).toBe('Les règles du jeu');
    expect(textes(racine, '[data-testid="regles-but"]')).toEqual(['Démasque l’intrus.']);
    expect(textes(racine, '[data-testid="regle"]')).toEqual(['Lis ton mot.', 'Vote.']);

    const details = racine.querySelector<HTMLDetailsElement>('[data-testid="regles-details"]');
    expect(details?.open).toBe(false);
    expect(volet?.contains(details)).toBe(true);
    expect(textes(racine, '[data-testid="regles-details"] h3')).toEqual(['Le vote', 'Les rôles']);
    expect(textes(racine, '[data-testid="regles-roles"] li')).toEqual([
      'Le dindon\u00a0: Il sort.',
    ]);
  });

  it('se passe d’exemple', async () => {
    expect((await monter()).querySelector('[data-testid="exemple"]')).toBeNull();
  });

  it('raconte l’exemple dans son propre volet replié', async () => {
    const racine = await monter({ intro: 'Léa joue.', etapes: ['Elle gagne.'] });
    const exemple = racine.querySelector<HTMLDetailsElement>('[data-testid="exemple"]');

    expect(exemple?.open).toBe(false);
    expect(textes(racine, '[data-testid="exemple"] summary')).toEqual(['Une partie, en exemple']);
    expect(textes(racine, '[data-testid="exemple"] p')).toEqual(['Léa joue.']);
    expect(textes(racine, '[data-testid="exemple"] li')).toEqual(['Elle gagne.']);
  });

  const ecouter = (racine: HTMLElement): HTMLButtonElement | null =>
    racine.querySelector<HTMLButtonElement>('[data-testid="ecouter-regles"]');

  it('ne propose pas d’écouter quand le téléphone ne sait pas lire à voix haute', async () => {
    expect(ecouter(await monter())).toBeNull();
  });

  it('lit le but et les étapes à voix haute, puis s’arrête au même bouton', async () => {
    const racine = await monter(null, true);
    const bouton = ecouter(racine);
    expect(bouton?.textContent.trim()).toBe('Écouter');

    bouton?.click();
    TestBed.tick();
    expect(lus).toEqual([['Démasque l’intrus.', 'Lis ton mot.', 'Vote.']]);
    expect(bouton?.textContent.trim()).toBe('Arrêter');

    bouton?.click();
    TestBed.tick();
    expect(enLecture()).toBe(false);
    expect(lus).toHaveLength(1);
  });

  it('se tait quand on replie les règles ou qu’on quitte l’écran', async () => {
    const racine = await monter(null, true);
    ecouter(racine)?.click();
    racine.querySelector('[data-testid="regles"]')?.dispatchEvent(new Event('toggle'));
    expect(enLecture()).toBe(false);

    ecouter(racine)?.click();
    expect(enLecture()).toBe(true);
    TestBed.resetTestingModule();
    expect(enLecture()).toBe(false);
  });

  it('ne prépare les enregistrements qu’à l’ouverture des règles', async () => {
    const racine = await monter(null, true);
    expect(prepares).toEqual([]);
    const volet = racine.querySelector<HTMLDetailsElement>('[data-testid="regles"]')!;
    volet.open = true;
    volet.dispatchEvent(new Event('toggle'));
    TestBed.tick();
    expect(prepares).toEqual([['Démasque l’intrus.', 'Lis ton mot.', 'Vote.']]);
  });

  it('dit que la voix enregistrée est une voix de synthèse', async () => {
    expect((await monter(null, true)).textContent).not.toContain('Voix de synthèse');
    TestBed.resetTestingModule();
    expect((await monter(null, true, true)).textContent).toContain('Voix de synthèse');
  });
});
