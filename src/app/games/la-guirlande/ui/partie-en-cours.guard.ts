import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionGuirlandeStore } from './session-guirlande.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionGuirlandeStore).enCours() || inject(Router).createUrlTree(['/la-guirlande']);
