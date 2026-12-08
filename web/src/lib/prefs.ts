// Small on-device preferences: saved listings, theme, and tap feedback.
import { useEffect, useState } from 'react';

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } };

// ---------- saved listings (kept on this device) ----------
const SAVED = 'tct-saved';
const listeners = new Set<() => void>();
export function getSaved(): string[] { return read<string[]>(SAVED, []); }
export function toggleSaved(id: string): boolean {
  const cur = getSaved(); const on = !cur.includes(id);
  write(SAVED, on ? [id, ...cur] : cur.filter(x => x !== id));
  listeners.forEach(f => f());
  return on;
}
export function useSaved(): string[] {
  const [s, setS] = useState(getSaved);
  useEffect(() => { const f = () => setS(getSaved()); listeners.add(f); window.addEventListener('storage', f); return () => { listeners.delete(f); window.removeEventListener('storage', f); }; }, []);
  return s;
}

// ---------- theme: auto follows the phone's dark mode ----------
export type ThemePref = 'auto' | 'day' | 'night';
const THEME = 'tct-theme';
export function getTheme(): ThemePref { return read<ThemePref>(THEME, 'auto'); }
export function applyTheme(p: ThemePref = getTheme()) {
  const dark = p === 'night' || (p === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'night' : 'day';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141B17' : '#F6F1E7');
  window.dispatchEvent(new CustomEvent('tct-theme', { detail: dark ? 'night' : 'day' }));
}
export function setTheme(p: ThemePref) { write(THEME, p); applyTheme(p); }
export function watchSystemTheme() {
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const f = () => { if (getTheme() === 'auto') applyTheme('auto'); };
  mq.addEventListener?.('change', f);
}

// ---------- tap feedback: a short buzz on phones that support it ----------
type HapticKind = 'tap' | 'success' | 'warn';
let nativeHaptics: ((k: HapticKind) => void) | null = null;
export function setNativeHaptics(fn: (k: HapticKind) => void) { nativeHaptics = fn; }
export function haptic(kind: HapticKind = 'tap') {
  try {
    if (nativeHaptics) { nativeHaptics(kind); return; }
    navigator.vibrate?.(kind === 'tap' ? 8 : kind === 'success' ? [10, 40, 18] : 30);
  } catch { /* no vibration */ }
}

// ---------- share a page ----------
export async function sharePage(title: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  const url = location.href;
  try {
    if (navigator.share) { await navigator.share({ title, text, url }); return 'shared'; }
    await navigator.clipboard.writeText(url); return 'copied';
  } catch (e) { return (e as Error)?.name === 'AbortError' ? 'shared' : 'failed'; }
}
