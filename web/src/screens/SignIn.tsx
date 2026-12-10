import { useEffect, useRef, useState } from 'react';
import { Icon } from '../lib/art';
import { go, href, useAction, useApp, type Route } from '../lib/app';
import { api } from '../lib/api';
import { AppBar } from '../components/ui';

export function SignIn({ route }: { route: Route }) {
  const next = route.query.get('next') || 'explore';
  const { session, profile, refreshProfile } = useApp();
  const { busy, run } = useAction();
  const [step, setStep] = useState<'email' | 'code' | 'name'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  // already signed in: finish the profile if needed, else continue
  useEffect(() => {
    if (!session || step === 'name') return;
    if (profile && !profile.full_name) setStep('name'); else if (profile) go(next);
  }, [session, profile]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(t); }, [wait]);
  useEffect(() => { if (step === 'code') codeRef.current?.focus(); }, [step]);

  const send = async () => {
    if (await run(() => api.sendCode(email.trim()).then(() => true))) { setStep('code'); setWait(45); }
  };
  const verify = async (c = code) => {
    if (c.length !== 6) return;
    const s = await run(() => api.verifyCode(email.trim(), c));
    if (s) { await refreshProfile(); }
  };
  const saveName = async () => {
    const p = await run(() => api.updateProfile({ full_name: name.trim(), phone: toPhone(phone) }));
    if (p) { await refreshProfile(); go(next); }
  };

  return (
    <>
      <AppBar backTo={step === 'code' ? false : undefined} />
      <div className="pad signin">
        {step === 'email' && <>
          <p className="eyebrow">Sign in or create an account</p>
          <h2 className="h-display">Your email</h2>
          <p className="muted">We'll email you a code and a sign-in link. No password to remember.</p>
          <form onSubmit={e => { e.preventDefault(); send(); }}>
            <label className="field"><span>Email address</span>
              <input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
            <button className="btn primary block" disabled={busy || !email.includes('@')}>{busy ? 'Sending…' : 'Email me a code'}</button>
          </form>
          <p className="fine center">By continuing you agree to the <a className="link inline" href={href('help#terms')}>terms</a> and <a className="link inline" href={href('help#privacy')}>privacy policy</a>.</p>
        </>}

        {step === 'code' && <>
          <p className="eyebrow">Check your inbox</p>
          <h2 className="h-display">Enter the code</h2>
          <p className="muted">Sent to <b>{email}</b>. Enter the 6-digit code, or just tap the sign-in link in the email. It can take a minute; check spam too.</p>
          <form onSubmit={e => { e.preventDefault(); verify(); }}>
            <label className="field"><span>6-digit code</span>
              <input ref={codeRef} className="code-in" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
                onChange={e => { const c = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(c); if (c.length === 6) verify(c); }} /></label>
            <button className="btn primary block" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Continue'}</button>
          </form>
          {api.mode === 'demo' && <p className="fine center">Demo mode: the code is <b className="mono">123456</b>.</p>}
          <div className="row gap center-row">
            <button className="btn ghost" onClick={() => { setStep('email'); setCode(''); }}>Use another email</button>
            <button className="btn ghost" disabled={wait > 0 || busy} onClick={send}>{wait ? `Resend in ${wait}s` : 'Resend code'}</button>
          </div>
        </>}

        {step === 'name' && <>
          <p className="eyebrow">One last thing</p>
          <h2 className="h-display">What should hosts call you?</h2>
          <p className="muted">Hosts see your name with each request. Your phone is shared only with a host who accepts.</p>
          <form onSubmit={e => { e.preventDefault(); saveName(); }}>
            <label className="field"><span>Full name</span><input autoComplete="name" required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label>
            <label className="field"><span>Mobile number (WhatsApp)</span>
              <div className="phone-in"><b>+91</b><input inputMode="tel" autoComplete="tel-national" value={phone} onChange={e => setPhone(e.target.value.replace(/[^0-9 ]/g, ''))} placeholder="98765 43210" /></div></label>
            <button className="btn primary block" disabled={busy || name.trim().length < 2}>Continue</button>
          </form>
          <p className="fine"><Icon name="lock" size={14} style={{ verticalAlign: '-2px' }} /> We never sell or share your details.</p>
        </>}
      </div>
    </>
  );
}

// Stored as +91 followed by the digits; numbers that already carry a country code are kept as typed.
export function toPhone(p: string): string | null {
  const d = p.replace(/[^0-9+]/g, '');
  if (!d) return null;
  if (d.startsWith('+')) return d;
  if (d.length === 10) return '+91' + d;
  return d;
}
