import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { accorderCouleurs, type CouleurDuJoueur } from '../../../core/joueurs/couleurs';
import { TableeComponent } from './tablee.component';

const TROIS = ['Alice', 'Bruno', 'Chloé'];

async function monter(
  prenoms: readonly string[],
  enPause?: readonly string[],
  couleurs: readonly CouleurDuJoueur[] = accorderCouleurs(prenoms, []),
): Promise<ComponentFixture<TableeComponent>> {
  const fixture = TestBed.createComponent(TableeComponent);
  fixture.componentRef.setInput('prenoms', prenoms);
  fixture.componentRef.setInput('couleurs', couleurs);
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

  it('colore chaque papillote de la couleur du joueur, et non de sa place', async () => {
    const couleurs = accorderCouleurs(TROIS, []);
    const racine = (await monter(['Chloé', 'Alice', 'Bruno'], [], couleurs))
      .nativeElement as HTMLElement;

    const teintes = Array.from(racine.querySelectorAll('app-papillote')).map((papillote) =>
      papillote.getAttribute('data-teinte'),
    );
    expect(teintes).toEqual(['sapin', 'or', 'griotte']);
  });
});
