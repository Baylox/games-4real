import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { Offre } from '../../domaine/types';
import { SessionFilousStore } from '../session-filous.store';
import type { JoueurAffiche } from '../vue-partie';
import { ChoixContratComponent } from './choix-contrat.component';

@Component({
  imports: [ChoixContratComponent],
  template: `<app-choix-contrat
    cle="manche-1"
    [numero]="1"
    [joueur]="joueur"
    voisin="Bruno"
    [offre]="offre"
  />`,
})
class HoteComponent {
  readonly joueur: JoueurAffiche = { id: 0, prenom: 'Léa', teinte: 'griotte' };
  readonly offre: Offre = ['discret', 'gourmand'];
}

describe('ChoixContratComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let racine: HTMLElement;

  afterEach(() => {
    fixture?.destroy();
    TestBed.resetTestingModule();
  });

  /** Monte l'écran et touche « C’est moi » : les deux contrats sont dévoilés. */
  async function monterDevoile(): Promise<void> {
    TestBed.configureTestingModule({
      providers: [{ provide: SessionFilousStore, useValue: { toucherAccepte: () => true } }],
    });
    fixture = TestBed.createComponent(HoteComponent);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    const cEstMoi = Array.from(racine.querySelectorAll<HTMLButtonElement>('button')).find(
      (bouton) => bouton.textContent?.trim() === 'C’est moi',
    );
    cEstMoi?.click();
    await fixture.whenStable();
  }

  const offres = (): HTMLButtonElement[] =>
    Array.from(racine.querySelectorAll<HTMLButtonElement>('[data-testid="offre"]'));

  it('montre une coche cachée aux lecteurs d’écran dans chaque contrat', async () => {
    await monterDevoile();

    expect(offres()).toHaveLength(2);
    for (const bouton of offres()) {
      const coche = bouton.querySelector('[data-testid="coche"]');
      expect(coche).not.toBeNull();
      expect(coche?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('ne marque comme choisi que le contrat touché', async () => {
    await monterDevoile();

    offres()[1].click();
    await fixture.whenStable();

    expect(offres().map((bouton) => bouton.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
    ]);
  });
});
