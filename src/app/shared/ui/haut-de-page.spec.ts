import { ApplicationRef, signal, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { revenirEnHautAChaqueEcran } from './haut-de-page';

describe('revenirEnHautAChaqueEcran', () => {
  afterEach(() => vi.restoreAllMocks());

  function suivre(depart: string | null) {
    const defiler = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const ecran = signal<string | null>(depart);
    TestBed.runInInjectionContext(() => revenirEnHautAChaqueEcran(ecran));
    TestBed.tick();
    return { defiler, ecran };
  }

  it('ne touche pas au défilement à l’ouverture de la partie', () => {
    const { defiler } = suivre('distribution:0');
    expect(defiler).not.toHaveBeenCalled();
  });

  it('revient en haut de page, sans animation, quand l’écran change', () => {
    const { defiler, ecran } = suivre('distribution:0');
    ecran.set('distribution:1');
    TestBed.tick();
    expect(defiler).toHaveBeenCalledTimes(1);
    expect(defiler).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
    ecran.set('indices:1');
    TestBed.tick();
    expect(defiler).toHaveBeenCalledTimes(2);
  });

  it('ne bouge pas tant que l’écran reste le même', () => {
    const { defiler, ecran } = suivre('vote:1');
    ecran.set('vote:1');
    TestBed.tick();
    expect(defiler).not.toHaveBeenCalled();
  });

  it('ne bouge pas quand la partie arrive ou s’en va', () => {
    const { defiler, ecran } = suivre(null);
    ecran.set('passage:1');
    TestBed.tick();
    ecran.set(null);
    TestBed.tick();
    expect(defiler).not.toHaveBeenCalled();
  });
});

describe('revenirEnHautAChaqueEcran, focus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  function afficher(html: string): void {
    document.body.innerHTML = html;
  }

  function suivre(depart: string | null): WritableSignal<string | null> {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const ecran = signal<string | null>(depart);
    TestBed.runInInjectionContext(() => revenirEnHautAChaqueEcran(ecran));
    TestBed.tick();
    return ecran;
  }

  async function changer(ecran: WritableSignal<string | null>, cle: string) {
    ecran.set(cle);
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('met le focus perdu sur le titre du nouvel écran, focalisable par programme', async () => {
    afficher('<button>C’est moi</button>');
    const bouton = document.querySelector('button')!;
    bouton.focus();
    const ecran = suivre('passage:0');
    afficher('<h1>Allume la mèche</h1><button>Allumer</button>');
    await changer(ecran, 'meche:0');
    const titre = document.querySelector('h1')!;
    expect(document.activeElement).toBe(titre);
    expect(titre.getAttribute('tabindex')).toBe('-1');
  });

  it('traite un bouton désactivé qui garde le focus comme un focus perdu', async () => {
    afficher('<h1>Passe le téléphone à Alice</h1><button>Joueur suivant</button>');
    const bouton = document.querySelector('button')!;
    bouton.focus();
    const ecran = suivre('roles:1:0');
    // Le même bouton reste dans la page pour le joueur suivant, désactivé, et garde le focus.
    document.querySelector('h1')!.textContent = 'Passe le téléphone à Bruno';
    bouton.disabled = true;
    expect(document.activeElement).toBe(bouton);
    await changer(ecran, 'roles:1:1');
    expect(document.activeElement).toBe(document.querySelector('h1'));
  });

  it('ne déplace pas le focus déjà posé sur un élément de la page', async () => {
    const ecran = suivre('question:0');
    afficher('<h1>La question</h1><p tabindex="-1">Qui a…</p>');
    const question = document.querySelector('p')!;
    question.focus();
    await changer(ecran, 'question:1');
    expect(document.activeElement).toBe(question);
  });

  it('ne déplace pas le focus au premier affichage', async () => {
    afficher('<h1>Passe le téléphone</h1>');
    suivre('passage:0');
    await TestBed.inject(ApplicationRef).whenStable();
    expect(document.activeElement).toBe(document.body);
    expect(document.querySelector('h1')!.hasAttribute('tabindex')).toBe(false);
  });
});
