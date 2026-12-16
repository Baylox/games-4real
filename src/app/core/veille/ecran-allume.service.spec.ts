import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { EcranAllumeService } from './ecran-allume.service';
import { VeilleService } from './veille.service';

@Component({ template: '' })
class EcranVideComponent {}

/** Monte le routeur avec des écrans vides et note les appels à la veille, dans l'ordre. */
function monter(): { readonly routeur: Router; readonly veille: readonly string[] } {
  const veille: string[] = [];
  const doublureVeille: Pick<VeilleService, 'activer' | 'desactiver'> = {
    activer: () => void veille.push('activer'),
    desactiver: () => void veille.push('desactiver'),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', pathMatch: 'full', component: EcranVideComponent },
        { path: 'podium', component: EcranVideComponent },
        { path: 'intrus', component: EcranVideComponent },
        { path: 'intrus/partie', component: EcranVideComponent },
        { path: 'un-jeu-a-venir/partie', component: EcranVideComponent },
        { path: 'la-bombe/partie', redirectTo: 'intrus' },
      ]),
      { provide: VeilleService, useValue: doublureVeille },
    ],
  });
  TestBed.inject(EcranAllumeService);
  return { routeur: TestBed.inject(Router), veille };
}

describe('EcranAllumeService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('ne demande rien tant qu’aucun écran n’est affiché', () => {
    const { veille } = monter();

    expect(veille).toEqual([]);
  });

  it('garde l’écran allumé en arrivant sur une partie', async () => {
    const { routeur, veille } = monter();

    await routeur.navigateByUrl('/intrus/partie');

    expect(veille).toEqual(['activer']);
  });

  it('vaut pour la partie d’un jeu qu’il ne connaît pas', async () => {
    const { routeur, veille } = monter();

    await routeur.navigateByUrl('/un-jeu-a-venir/partie');

    expect(veille).toEqual(['activer']);
  });

  it('rend la main dès qu’on quitte la partie', async () => {
    const { routeur, veille } = monter();

    await routeur.navigateByUrl('/intrus/partie');
    await routeur.navigateByUrl('/podium');

    expect(veille).toEqual(['activer', 'desactiver']);
  });

  it('laisse l’écran s’éteindre à l’accueil et sur la configuration', async () => {
    const { routeur, veille } = monter();

    await routeur.navigateByUrl('/');
    await routeur.navigateByUrl('/intrus');

    expect(veille).toEqual(['desactiver', 'desactiver']);
  });

  it('juge l’adresse d’arrivée quand une partie refusée renvoie ailleurs', async () => {
    const { routeur, veille } = monter();

    await routeur.navigateByUrl('/la-bombe/partie');

    expect(routeur.url).toBe('/intrus');
    expect(veille).toEqual(['desactiver']);
  });
});
