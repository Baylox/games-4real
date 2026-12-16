import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionBombeStore } from './session-bombe.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionBombeStore).enCours() || inject(Router).createUrlTree(['/la-bombe']);
