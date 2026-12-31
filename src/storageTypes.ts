import type { State } from './logic/sync';

/** device: this phone · cloud: the person's FormFlow account · account: the viewer's private space on claude.ai · browser: this browser only */
export type Where = 'device' | 'cloud' | 'account' | 'browser';
export interface AccountState {
  /** false when the app was built without a database: no login is shown */
  on: boolean;
  /** set while someone is signed in */
  email?: string;
  /** the email address was confirmed with the link */
  confirmed?: boolean;
  /** signed in with Google */
  google?: boolean;
  /** login: the password is needed again · problem: the database refused */
  state: 'saved' | 'sending' | 'offline' | 'problem' | 'login';
}
export interface Handlers {
  onState(s: State, where: Where): void;
  /** the saved data is taking long to arrive */
  onSlow(): void;
  /** false while a change could not be saved */
  onSaved(ok: boolean): void;
  onAccount(a: AccountState): void;
}
export interface Auth {
  signUp(email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  /** set when "Continue with Google" can be used */
  google?(): Promise<void>;
  reset(email: string): Promise<void>;
  /** sends the link that confirms the email address again */
  confirm(): Promise<void>;
  signOut(force?: boolean): Promise<void>;
  /** without a password, Google is asked again */
  remove(password?: string): Promise<void>;
  syncNow(): Promise<void>;
}
export interface Storage { start(h: Handlers): () => void; save(s: State): void; useLocal(): void; auth?: Auth }
