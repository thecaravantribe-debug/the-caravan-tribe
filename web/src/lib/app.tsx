// Routing (hash URLs, so it works on any static host) and app-wide state: who is signed in, toasts.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, friendly } from './api';
import type { Profile, Session } from './types';

// ---------- router ----------
export interface Route { path: string[]; query: URLSearchParams; raw: string }
function parse(): Route {
  const raw = location.hash.replace(/^#\/?/, '');
  const [p, q] = raw.split('?');
  return { path: p ? p.split('/').filter(Boolean).map(decodeURIComponent) : [], query: new URLSearchParams(q || ''), raw };
}
export function useRoute(): Route {
  const [r, setR] = useState(parse);
  useEffect(() => { const on = () => setR(parse()); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  return r;
}
export const href = (path: string) => '#/' + path.replace(/^\/+/, '');
export const go = (path: string) => { location.hash = href(path); };
export const back = (fallback = '') => { if (history.length > 1) history.back(); else go(fallback); };

// ---------- app state ----------
interface Ctx {
  session: Session | null;
  profile: Profile | null;
  ready: boolean;
  refreshProfile(): Promise<void>;
  toast(msg: string): void;
  needSignIn(next: string): boolean;     // true (and redirects) if not signed in
}
const AppCtx = createContext<Ctx>(null as any);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState('');
  const timer = useRef<number>();

  const refreshProfile = useCallback(async () => { try { setProfile(await api.myProfile()); } catch { setProfile(null); } }, []);
  useEffect(() => {
    let alive = true;
    api.getSession().then(async s => { if (!alive) return; setSession(s); if (s) await refreshProfile(); setReady(true); });
    const off = api.onAuthChange(async s => { setSession(s); if (s) await refreshProfile(); else setProfile(null); });
    return () => { alive = false; off(); };
  }, [refreshProfile]);

  const toast = useCallback((m: string) => { setMsg(m); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(''), 3600); }, []);
  const value = useMemo<Ctx>(() => ({
    session, profile, ready, refreshProfile, toast,
    needSignIn(next) { if (session) return false; go('signin?next=' + encodeURIComponent(next)); return true; },
  }), [session, profile, ready, refreshProfile, toast]);

  return (
    <AppCtx.Provider value={value}>
      {children}
      <div className={'toast' + (msg ? ' show' : '')} role="status" aria-live="polite">{msg}</div>
    </AppCtx.Provider>
  );
}

// ---------- data loading ----------
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | undefined; error: string; loading: boolean; reload(): void } {
  const [state, setState] = useState<{ data?: T; error: string; loading: boolean }>({ error: '', loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setState(s => ({ ...s, loading: true, error: '' }));
    fn().then(d => alive && setState({ data: d, error: '', loading: false }), e => alive && setState({ error: friendly(e), loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data: state.data, error: state.error, loading: state.loading, reload: () => setN(x => x + 1) };
}

// Wraps an async action with a busy flag and a friendly error toast.
export function useAction() {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async <T,>(fn: () => Promise<T>, ok?: string): Promise<T | undefined> => {
    setBusy(true);
    try { const r = await fn(); if (ok) toast(ok); return r; }
    catch (e) { toast(friendly(e)); return undefined; }
    finally { setBusy(false); }
  }, [toast]);
  return { busy, run };
}

// Renders children only for signed-in users; otherwise sends them to sign in and back.
export function RequireSignIn({ next, children }: { next: string; children: ReactNode }) {
  const { session, ready } = useApp();
  useEffect(() => { if (ready && !session) go('signin?next=' + encodeURIComponent(next)); }, [ready, session, next]);
  if (!ready || !session) return null;
  return <>{children}</>;
}
