import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { ModeAffichageMot } from '../../../../core/preferences/affichage-mot';
import type { JoueurAffiche } from '../vue-partie';
import { CarteSecreteComponent } from './carte-secrete.component';

const ALICE: JoueurAffiche = { id: 0, prenom: 'Alice', teinte: 'or' };
const BRUNO: JoueurAffiche = { id: 1, prenom: 'Bruno', teinte: 'sapin' };

interface Montage {
  readonly fixture: ComponentFixture<CarteSecreteComponent>;
  readonly bouton: HTMLButtonElement;
  readonly apparitions: () => number;
  readonly lectures: () => number;
}

/** Comme l'écran parent : la carte passe à « vue » dès qu'elle a été lue. */
async function monter(mode: ModeAffichageMot, vu: boolean): Promise<Montage> {
  const fixture = TestBed.createComponent(CarteSecreteComponent);
  fixture.componentRef.setInput('joueur', ALICE);
  fixture.componentRef.setInput('complice', false);
  fixture.componentRef.setInput('alibi', 'Au marché de Noël');
  fixture.componentRef.setInput('vu', vu);
  fixture.componentRef.setInput('libelleSuite', 'Passer à Bruno');
  fixture.componentRef.setInput('mode', mode);
  let apparitions = 0;
  let lectures = 0;
  fixture.componentInstance.apparition.subscribe(() => (apparitions += 1));
  fixture.componentInstance.lu.subscribe(() => {
    lectures += 1;
    fixture.componentRef.setInput('vu', true);
  });
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const racine = fixture.nativeElement as HTMLElement;
  const bouton = racine.querySelector<HTMLButtonElement>('[data-testid="bouton-mot"]');
  if (bouton === null) {
    throw new Error('Aucun bouton sous la carte');
  }
  return { fixture, bouton, apparitions: () => apparitions, lectures: () => lectures };
}

async function toucher(montage: Montage): Promise<void> {
  montage.bouton.click();
  await montage.fixture.whenStable();
}

async function maintenirPuisLacher(montage: Montage): Promise<void> {
  montage.bouton.dispatchEvent(new Event('pointerdown'));
  await montage.fixture.whenStable();
  montage.bouton.dispatchEvent(new Event('pointerup'));
  await montage.fixture.whenStable();
}

describe('CarteSecreteComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('écrit plus petit un lieu plus long que ceux du jeu, comme un long alibi de la famille', async () => {
    const lieu = async (): Promise<HTMLElement | null> =>
      (montage.fixture.nativeElement as HTMLElement).querySelector('[data-testid="lieu"]');
    const montage = await monter('toucher', false);
    await toucher(montage);
    expect((await lieu())?.getAttribute('data-taille')).toBeNull();

    montage.fixture.componentRef.setInput('alibi', 'dans la vieille 4L de tonton Jean-Pierre');
    await montage.fixture.whenStable();

    expect((await lieu())?.getAttribute('data-taille')).toBe('long');
  });

  it('à la première ouverture d’une carte non vue, émet l’apparition et la lecture', async () => {
    const montage = await monter('toucher', false);

    await toucher(montage);

    expect(montage.apparitions()).toBe(1);
    expect(montage.lectures()).toBe(1);
  });

  it('ouvrir, refermer puis rouvrir la carte ne fait vibrer qu’une fois', async () => {
    const montage = await monter('toucher', false);

    await toucher(montage);
    await toucher(montage);
    await toucher(montage);

    expect(montage.apparitions()).toBe(1);
    expect(montage.lectures()).toBe(1);
  });

  it('en mode maintenir, relire la carte ne fait pas vibrer non plus', async () => {
    const montage = await monter('maintenir', false);

    await maintenirPuisLacher(montage);
    await maintenirPuisLacher(montage);

    expect(montage.apparitions()).toBe(1);
  });

  it('une carte déjà vue, rouverte en cours de partie, ne fait jamais vibrer', async () => {
    const montage = await monter('toucher', true);

    await toucher(montage);
    await toucher(montage);
    await toucher(montage);

    expect(montage.apparitions()).toBe(0);
    expect(montage.lectures()).toBe(0);
  });

  it('la carte du joueur suivant, pas encore vue, fait vibrer à son tour', async () => {
    const montage = await monter('toucher', false);
    await toucher(montage);

    montage.fixture.componentRef.setInput('joueur', BRUNO);
    montage.fixture.componentRef.setInput('vu', false);
    await montage.fixture.whenStable();
    await toucher(montage);

    expect(montage.apparitions()).toBe(2);
  });
});
