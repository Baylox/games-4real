import { ErreurSession } from './erreurs';
import type { EtapeDe, Phase, SessionDe1A10 } from './types';

export function exigerPhase<P extends Phase>(session: SessionDe1A10, phase: P): EtapeDe<P> {
  if (session.etape.phase !== phase) {
    throw new ErreurSession(
      'PHASE_INCORRECTE',
      `${phase} attendue, ${session.etape.phase} en cours`,
    );
  }
  return session.etape as EtapeDe<P>;
}
