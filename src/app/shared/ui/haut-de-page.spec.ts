import { signal } from '@angular/core';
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
