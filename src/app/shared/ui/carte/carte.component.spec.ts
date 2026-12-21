import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { PapilloteComponent } from '../papillote/papillote.component';
import type { Teinte } from '../teintes';
import { CarteComponent } from './carte.component';

@Component({
  imports: [CarteComponent],
  template: `<app-carte [taille]="taille()" [teinte]="teinte()" [ouverte]="ouverte()"
    ><span data-testid="secret">Sapin</span></app-carte
  >`,
})
class HoteCarte {
  readonly taille = input<'mini' | 'moyenne' | 'grande'>('grande');
  readonly teinte = input<Teinte>('or');
  readonly ouverte = input(false);
}

/** La guirlande écrit encore `<app-papillote>` : la carte doit y répondre. */
@Component({
  imports: [PapilloteComponent],
  template: `<app-papillote taille="mini" teinte="sapin" />`,
})
class HoteAncienNom {}

async function monter(entrees: Partial<{ taille: string; teinte: string; ouverte: boolean }> = {}) {
  const fixture = TestBed.createComponent(HoteCarte);
  for (const [nom, valeur] of Object.entries(entrees)) {
    fixture.componentRef.setInput(nom, valeur);
  }
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const racine = fixture.nativeElement as HTMLElement;
  const carte = racine.querySelector('app-carte') as HTMLElement;
  return { fixture, racine, carte };
}

describe('CarteComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('montre une grande carte de dos, sa face cachée tant qu’elle n’est pas retournée', async () => {
    const { carte } = await monter();

    expect(carte.querySelector('.carte__dos')).not.toBeNull();
    expect(carte.querySelector('.face-carte')).not.toBeNull();
    expect(carte.classList).not.toContain('carte--ouverte');
    expect(carte.getAttribute('aria-hidden')).toBeNull();
  });

  it('se retourne quand elle est ouverte, et porte ce qu’on lui confie sur sa face', async () => {
    const { carte } = await monter({ ouverte: true });

    expect(carte.classList).toContain('carte--ouverte');
    expect(carte.querySelector('.face-carte [data-testid="secret"]')?.textContent).toBe('Sapin');
  });

  it('prend la teinte du joueur', async () => {
    const { carte } = await monter({ teinte: 'griotte' });

    expect(carte.getAttribute('data-teinte')).toBe('griotte');
  });

  it('en mini ou en moyenne, n’est qu’un repère de couleur : pas de face, cachée aux lecteurs d’écran', async () => {
    for (const taille of ['mini', 'moyenne']) {
      const { carte } = await monter({ taille });

      expect(carte.classList).toContain(`carte--${taille}`);
      expect(carte.querySelector('.face-carte')).toBeNull();
      expect(carte.getAttribute('aria-hidden')).toBe('true');
      TestBed.resetTestingModule();
    }
  });

  it('répond encore au nom `app-papillote`, pour les écrans qui ne sont pas passés aux cartes', async () => {
    const fixture = TestBed.createComponent(HoteAncienNom);
    fixture.autoDetectChanges();
    await fixture.whenStable();

    const ancienne = (fixture.nativeElement as HTMLElement).querySelector('app-papillote');
    const carte = ancienne?.querySelector('app-carte');
    expect(carte?.querySelector('.carte__dos')).not.toBeNull();
    expect(carte?.getAttribute('data-teinte')).toBe('sapin');
    expect(carte?.classList).toContain('carte--mini');
    expect(ancienne?.getAttribute('data-teinte')).toBe('sapin');
  });
});
