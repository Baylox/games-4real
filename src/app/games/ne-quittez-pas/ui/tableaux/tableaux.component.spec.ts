import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { TableauxComponent } from './tableaux.component';

async function monter(vols: number | null): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(TableauxComponent);
  fixture.componentRef.setInput('vols', vols);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

const genres = (racine: HTMLElement): (string | null)[] =>
  Array.from(racine.querySelectorAll('[data-tableau]')).map((cadre) =>
    cadre.getAttribute('data-tableau'),
  );

describe('TableauxComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('avant le compte, un seul tableau sous son drap : rien ne dit combien manquent', async () => {
    expect(genres(await monter(null))).toEqual(['voile']);
  });

  it('après le compte, un cadre vide par tableau disparu', async () => {
    expect(genres(await monter(2))).toEqual(['vide', 'vide']);
  });

  it('sans vol, le tableau est à sa place', async () => {
    expect(genres(await monter(0))).toEqual(['entier']);
  });
});
