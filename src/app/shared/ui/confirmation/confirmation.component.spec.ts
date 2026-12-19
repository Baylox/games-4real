import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfirmationComponent } from './confirmation.component';

@Component({
  imports: [ConfirmationComponent],
  template: `
    <button type="button" (click)="ouverte.set(true)">Ouvrir</button>
    <app-confirmation
      [ouverte]="ouverte()"
      titre="Retirer Bruno ?"
      libelleConfirmer="Retirer Bruno"
      [danger]="danger()"
      (confirme)="ouverte.set(false)"
      (annule)="ouverte.set(false)"
    >
      <p>Ses points seront perdus.</p>
    </app-confirmation>
  `,
})
class HoteComponent {
  readonly ouverte = signal(false);
  readonly danger = signal(false);
}

describe('ConfirmationComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let racine: HTMLElement;

  afterEach(() => {
    fixture?.destroy();
    TestBed.resetTestingModule();
  });

  function bouton(libelle: string): HTMLButtonElement {
    const trouve = Array.from(racine.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidat) => candidat.textContent?.trim() === libelle,
    );
    if (trouve === undefined) {
      throw new Error(`Bouton « ${libelle} » introuvable`);
    }
    return trouve;
  }

  async function ouvrir(danger: boolean): Promise<void> {
    fixture = TestBed.createComponent(HoteComponent);
    racine = fixture.nativeElement as HTMLElement;
    document.body.appendChild(racine);
    fixture.componentInstance.danger.set(danger);
    await fixture.whenStable();
    const ouvrir = bouton('Ouvrir');
    ouvrir.focus();
    ouvrir.click();
    await fixture.whenStable();
  }

  it('place le focus sur « Annuler » à l’ouverture d’une confirmation destructrice', async () => {
    await ouvrir(true);

    expect(racine.querySelector('dialog')?.open).toBe(true);
    expect(document.activeElement).toBe(bouton('Annuler'));
  });

  it('garde l’ordre des boutons : l’action d’abord, « Annuler » ensuite', async () => {
    await ouvrir(true);

    const libelles = Array.from(racine.querySelectorAll('dialog button')).map((candidat) =>
      candidat.textContent?.trim(),
    );
    expect(libelles).toEqual(['Retirer Bruno', 'Annuler']);
  });

  it('ne déplace pas le focus sur « Annuler » quand l’action n’est pas destructrice', async () => {
    await ouvrir(false);

    expect(racine.querySelector('dialog')?.open).toBe(true);
    expect(document.activeElement).not.toBe(bouton('Annuler'));
  });

  it('rend le focus au bouton d’ouverture quand on annule', async () => {
    await ouvrir(true);

    bouton('Annuler').click();
    await fixture.whenStable();

    expect(racine.querySelector('dialog')?.open).toBe(false);
    expect(document.activeElement).toBe(bouton('Ouvrir'));
  });
});
