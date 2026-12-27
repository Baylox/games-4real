import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { JoueurAffiche } from '../vue-partie';
import { ChoixComponent } from './choix.component';

const JOUEURS: readonly JoueurAffiche[] = [
  { id: 0, prenom: 'Léa', teinte: 'griotte' },
  { id: 1, prenom: 'Bruno', teinte: 'or' },
  { id: 2, prenom: 'Chloé', teinte: 'sapin' },
];

@Component({
  imports: [ChoixComponent],
  template: `<app-choix
    cle="vote"
    moment="Jour 1"
    titre="Qui est le faussaire ?"
    chapeau="Touche un prénom."
    [joueurs]="joueurs"
    [libelleValider]="libelle"
  />`,
})
class HoteComponent {
  readonly joueurs = JOUEURS;
  readonly libelle = (): string => 'Valider';
}

describe('ChoixComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let racine: HTMLElement;

  afterEach(() => {
    fixture?.destroy();
    TestBed.resetTestingModule();
  });

  async function monter(): Promise<void> {
    fixture = TestBed.createComponent(HoteComponent);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const choix = (): HTMLButtonElement[] =>
    Array.from(racine.querySelectorAll<HTMLButtonElement>('[data-testid="choix"]'));

  it('montre une coche cachée aux lecteurs d’écran dans chaque prénom', async () => {
    await monter();

    expect(choix()).toHaveLength(3);
    for (const bouton of choix()) {
      const coche = bouton.querySelector('[data-testid="coche"]');
      expect(coche).not.toBeNull();
      expect(coche?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('ne marque comme choisi que le prénom touché', async () => {
    await monter();

    choix()[1].click();
    await fixture.whenStable();

    expect(choix().map((bouton) => bouton.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ]);
  });
});
