import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { Teinte } from '../teintes';
import { SacreComponent } from './sacre.component';

@Component({
  imports: [SacreComponent],
  template: `<app-sacre [teintes]="teintes()"><h1>Alice gagne la partie</h1></app-sacre>`,
})
class HoteSacre {
  readonly teintes = input<readonly Teinte[]>(['or']);
}

async function monter(teintes: readonly Teinte[]): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(HoteSacre);
  fixture.componentRef.setInput('teintes', teintes);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('SacreComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('pose une carte à la couleur de chaque joueur à l’honneur, dans l’ordre', async () => {
    const racine = await monter(['griotte', 'sapin', 'griotte']);

    const cartes = Array.from(racine.querySelectorAll('app-carte'));
    expect(cartes.map((carte) => carte.getAttribute('data-teinte'))).toEqual([
      'griotte',
      'sapin',
      'griotte',
    ]);
  });

  it('garde le titre, et cache les cartes aux lecteurs d’écran', async () => {
    const racine = await monter(['or']);

    expect(racine.querySelector('h1')?.textContent).toBe('Alice gagne la partie');
    expect(racine.querySelector('app-carte')?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(racine.querySelector('h1')?.closest('[aria-hidden="true"]')).toBeNull();
  });
});
