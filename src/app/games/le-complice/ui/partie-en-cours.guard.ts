import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionCompliceStore } from './session-complice.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionCompliceStore).enCours() || inject(Router).createUrlTree(['/le-complice']);
