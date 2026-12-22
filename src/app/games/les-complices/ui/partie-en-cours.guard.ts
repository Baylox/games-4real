import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionComplicesStore } from './session-complices.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionComplicesStore).enCours() || inject(Router).createUrlTree(['/les-complices']);
