import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { TableeComponent } from './tablee.component';

const TROIS = ['Alice', 'Bruno', 'Chloé'];

async function monter(
  prenoms: readonly string[],
  enPause?: readonly string[],
): Promise<ComponentFixture<TableeComponent>> {
  const fixture = TestBed.createComponent(TableeComponent);
  fixture.componentRef.setInput('prenoms', prenoms);
  if (enPause !== undefined) {
    fixture.componentRef.setInput('enPause', enPause);
  }
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture;
}

const texte = (noeud: Element): string => noeud.textContent?.replace(/\s+/g, ' ').trim() ?? '';

const enPauseAffiches = (racine: HTMLElement): string[] =>
  Array.from(racine.querySelectorAll('[data-testid="tablee-en-pause"]')).map(texte);

describe('TableeComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('compte les joueurs et les nomme dans l’ordre de la table', async () => {
    const racine = (await monter(TROIS)).nativeElement as HTMLElement;

    expect(texte(racine)).toBe('3 joueurs : Alice, Bruno et Chloé');
    expect(enPauseAffiches(racine)).toEqual([]);
  });

  it('laisse un joueur en pause à sa place, avec la mention « en pause », sans le compter', async () => {
    const racine = (await monter(TROIS, ['Bruno'])).nativeElement as HTMLElement;

    expect(texte(racine)).toBe('2 joueurs : Alice, Bruno (en pause) et Chloé');
    expect(enPauseAffiches(racine)).toEqual(['Bruno (en pause)']);
  });

  it('garde une papillote par joueur inscrit, en pause ou non', async () => {
    const racine = (await monter(TROIS, ['Bruno'])).nativeElement as HTMLElement;

    expect(racine.querySelectorAll('app-papillote')).toHaveLength(3);
  });
});
