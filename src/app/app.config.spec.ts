import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { appConfig } from './app.config';
import { MOTS_A_EMPORTER } from './core/transfert/mots-a-emporter.token';
import { MotsFamilleService } from './games/intrus/ui/mots-famille.service';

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
});
