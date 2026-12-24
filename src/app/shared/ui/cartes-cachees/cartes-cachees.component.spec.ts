import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { CartesCacheesComponent, type CarteCachee } from './cartes-cachees.component';

async function monter(cartes: readonly CarteCachee[]): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(CartesCacheesComponent);
  fixture.componentRef.setInput('cartes', cartes);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('CartesCacheesComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('montre une carte inconnue sans la couleur d’aucun joueur', async () => {
    const racine = await monter(['inconnue', 'inconnue']);

    const cartes = Array.from(racine.querySelectorAll('.cachee'));
    expect(cartes).toHaveLength(2);
    expect(cartes.every((carte) => carte.classList.contains('cachee--inconnue'))).toBe(true);
    expect(new Set(cartes.map((carte) => carte.outerHTML)).size).toBe(1);
  });

  it('montre la carte d’un joueur connu de dos, à sa couleur', async () => {
    const racine = await monter(['sapin']);

    expect(racine.querySelector('app-carte')?.getAttribute('data-teinte')).toBe('sapin');
    expect(racine.querySelector('.cachee--inconnue')).toBeNull();
  });

  it('ne dit rien : un pur décor', async () => {
    const racine = await monter(['inconnue']);

    expect(racine.textContent?.trim()).toBe('');
    expect(racine.getAttribute('aria-hidden')).toBe('true');
  });
});
