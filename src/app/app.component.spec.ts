import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { AppComponent } from './app.component';
import { VeilleService } from './core/veille/veille.service';

@Component({ template: '' })
class EcranVideComponent {}

describe('AppComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('garde l’écran allumé pendant une partie, sans que le jeu ait à le demander', async () => {
    const veille: string[] = [];
    const doublureVeille: Pick<VeilleService, 'activer' | 'desactiver'> = {
      activer: () => void veille.push('activer'),
      desactiver: () => void veille.push('desactiver'),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: EcranVideComponent },
          { path: 'de-1-a-10/partie', component: EcranVideComponent },
        ]),
        { provide: VeilleService, useValue: doublureVeille },
      ],
    });
    TestBed.createComponent(AppComponent);
    const routeur = TestBed.inject(Router);

    await routeur.navigateByUrl('/de-1-a-10/partie');
    expect(veille).toEqual(['activer']);

    await routeur.navigateByUrl('/');
    expect(veille).toEqual(['activer', 'desactiver']);
  });
});
