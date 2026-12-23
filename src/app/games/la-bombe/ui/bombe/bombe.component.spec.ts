import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BombeComponent } from './bombe.component';

async function monter(allumee: boolean): Promise<HTMLElement> {
  TestBed.configureTestingModule({ imports: [BombeComponent] });
  const fixture = TestBed.createComponent(BombeComponent);
  fixture.componentRef.setInput('allumee', allumee);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const image = (racine: HTMLElement) => racine.querySelector('img');
const etincelle = (racine: HTMLElement) => racine.querySelector('[data-testid="etincelle"]');

describe('BombeComponent', () => {
  it('est une image décorative, muette pour les lecteurs d’écran', async () => {
    const racine = await monter(false);
    expect(racine.getAttribute('aria-hidden')).toBe('true');
    expect(image(racine)?.getAttribute('src')).toBe('objets/bombe.webp');
    expect(image(racine)?.getAttribute('alt')).toBe('');
  });

  it('n’a d’étincelle que mèche allumée', async () => {
    expect(etincelle(await monter(false))).toBeNull();
    TestBed.resetTestingModule();
    expect(etincelle(await monter(true))).not.toBeNull();
  });

  it('garde la même image, éteinte ou allumée : elle ne dit rien du temps qui reste', async () => {
    const eteinte = image(await monter(false))?.outerHTML;
    TestBed.resetTestingModule();
    expect(eteinte).toBeDefined();
    expect(image(await monter(true))?.outerHTML).toBe(eteinte);
  });
});
