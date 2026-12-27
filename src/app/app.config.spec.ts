import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { appConfig } from './app.config';
import { ALIBIS_A_EMPORTER } from './core/transfert/alibis-a-emporter.token';
import { MOTS_A_EMPORTER } from './core/transfert/mots-a-emporter.token';
import { THEMES_A_EMPORTER } from './core/transfert/themes-a-emporter.token';
import { MotsFamilleService } from './games/intrus/ui/mots-famille.service';
import { ThemesFamilleService } from './games/la-bombe/ui/themes-famille.service';
import { AlibisFamilleService } from './games/les-complices/ui/alibis-famille.service';

describe('appConfig', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('confie au transfert les mots de la famille de L’intrus', () => {
    const injecteur = createEnvironmentInjector(
      appConfig.providers,
      TestBed.inject(EnvironmentInjector),
    );

    expect(injecteur.get(MOTS_A_EMPORTER)).toBe(injecteur.get(MotsFamilleService));
    injecteur.destroy();
  });

  it('confie au transfert les thèmes de la famille de La bombe', () => {
    const injecteur = createEnvironmentInjector(
      appConfig.providers,
      TestBed.inject(EnvironmentInjector),
    );

    expect(injecteur.get(THEMES_A_EMPORTER)).toBe(injecteur.get(ThemesFamilleService));
    injecteur.destroy();
  });

  it('confie au transfert les alibis de la famille des Complices', () => {
    const injecteur = createEnvironmentInjector(
      appConfig.providers,
      TestBed.inject(EnvironmentInjector),
    );

    expect(injecteur.get(ALIBIS_A_EMPORTER)).toBe(injecteur.get(AlibisFamilleService));
    injecteur.destroy();
  });
});
