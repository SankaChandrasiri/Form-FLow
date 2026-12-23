import type { State } from './logic/sync';

/** device: this phone · account: the viewer's private space on claude.ai · browser: this browser only */
export type Where = 'device' | 'account' | 'browser';
export interface Handlers {
  onState(s: State, where: Where): void;
  /** the saved data is taking long to arrive */
  onSlow(): void;
  /** false while a change could not be saved */
  onSaved(ok: boolean): void;
}
export interface Storage { start(h: Handlers): () => void; save(s: State): void; useLocal(): void }
