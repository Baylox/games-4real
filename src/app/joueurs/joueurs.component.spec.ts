import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import { JoueursComponent } from './joueurs.component';

describe('JoueursComponent', () => {
  let fixture: ComponentFixture<JoueursComponent>;
  let racine: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StockageService, useValue: creerStockageEnMemoire() },
      ],
    });
    fixture = TestBed.createComponent(JoueursComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  async function saisirPuisAjouter(prenom: string): Promise<void> {
    const champ = racine.querySelector<HTMLInputElement>('#nouveau-prenom');
    const formulaire = champ?.closest('form');
    if (!champ || !formulaire) {
      throw new Error('Formulaire d’ajout introuvable');
    }
    champ.value = prenom;
    champ.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    formulaire.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  const joueursInscrits = (): string[] =>
    Array.from(racine.querySelectorAll('[data-testid="joueur"]')).map(
      (ligne) => ligne.textContent?.trim() ?? '',
    );

  it('invite à ajouter des joueurs quand la liste est vide', () => {
    expect(joueursInscrits()).toEqual([]);
    expect(racine.textContent).toContain('Personne pour l’instant');
  });

  it('ajoute un joueur puis refuse un doublon écrit avec une autre casse, avec un message précis', async () => {
    await saisirPuisAjouter('Alice');
    expect(joueursInscrits()).toEqual(['Alice']);

    await saisirPuisAjouter('  alice ');

    expect(joueursInscrits()).toEqual(['Alice']);
    const erreur = racine.querySelector('[data-testid="erreur-ajout"]')?.textContent ?? '';
    expect(erreur).toContain('Alice joue déjà');
    expect(racine.querySelector('#nouveau-prenom')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('ne demande un prénom qu’après une tentative d’ajout à vide, jamais sur un champ qu’on vient de vider', async () => {
    const erreur = (): string =>
      racine.querySelector('[data-testid="erreur-ajout"]')?.textContent?.trim() ?? '';
    expect(erreur()).toBe('');

    await saisirPuisAjouter('');
    expect(erreur()).toBe('Écris un prénom.');

    const champ = racine.querySelector<HTMLInputElement>('#nouveau-prenom');
    if (!champ) {
      throw new Error('Champ introuvable');
    }
    for (const valeur of ['A', '']) {
      champ.value = valeur;
      champ.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
      expect(erreur()).toBe('');
    }
  });
});
