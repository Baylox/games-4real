import { InjectionToken } from '@angular/core';

export const ALEA = new InjectionToken<() => number>('ALEA', {
  providedIn: 'root',
  factory: () => Math.random,
});
