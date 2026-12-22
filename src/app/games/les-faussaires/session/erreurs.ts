export type CodeErreurSession = 'PHASE_INCORRECTE' | 'ETAPE_INCORRECTE' | 'TELEGRAMME_PAS_VU';

export class ErreurSession extends Error {
  readonly code: CodeErreurSession;

  constructor(code: CodeErreurSession, detail?: string) {
    super(detail === undefined ? code : `${code} : ${detail}`);
    this.name = 'ErreurSession';
    this.code = code;
  }
}
