export type CodeErreurSession = 'PHASE_INCORRECTE';

export class ErreurSession extends Error {
  readonly code: CodeErreurSession;

  constructor(code: CodeErreurSession, detail: string) {
    super(`${code} : ${detail}`);
    this.name = 'ErreurSession';
    this.code = code;
  }
}
