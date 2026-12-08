// Admin queue, Tribe Routes, profile, help and the "join the tribe" survey.
import { useState } from 'react';
import { Icon, Pic, ROUTES, SAMPLE, Seal, SceneOnly } from '../lib/art';
import { go, href, useAction, useApp, useLoad } from '../lib/app';
import { api } from '../lib/api';
import { resetDemo } from '../lib/api-demo';
import { inr, shortDate } from '../lib/pricing';
import { AppBar, Empty, ErrorBox, Loading, StatusPill } from '../components/ui';
import { toPhone } from './SignIn';
import { getTheme, setTheme, type ThemePref } from '../lib/prefs';
import { waLink } from './Trips';
import type { Listing } from '../lib/types';

// ---------- admin ----------
export function Admin() {
  const { profile } = useApp();
  const { data, error, loading, reload } = useLoad(async () => {
    if (!profile?.is_admin) return null;
    const [queue, bookings] = await Promise.all([api.queue(), api.allBookings()]);
    return { queue, bookings };
  }, [profile?.is_admin]);
  if (!profile?.is_admin) return <div className="pad"><ErrorBox msg="This page is for the Raw Expeditions team." /></div>;
  if (loading && !data) return <Loading />;
  if (error) return <div className="pad"><ErrorBox msg={error} retry={reload} /></div>;
  return (
    <>
      <AppBar title="Admin" backTo={false} />
      <div className="pad">
        {api.mode === 'demo' && <div className="note"><Icon name="bulb" size={18} /><p>In demo mode every account is an admin, so you can try approving your own listing.</p></div>}
        <h3 className="h-sec left">Listings waiting for review ({data!.queue.length})</h3>
        {data!.queue.length ? data!.queue.map(l => <ReviewCard key={l.id} l={l} onDone={reload} />) : <Empty icon="check"><p>Nothing waiting. Good work.</p></Empty>}
        <h3 className="h-sec left">Latest bookings</h3>
        {data!.bookings.length ? (
          <div className="table-wrap"><table className="tbl"><thead><tr><th>Ref</th><th>Listing</th><th>Dates</th><th>Total</th><th>Status</th><th>Paid</th></tr></thead>
            <tbody>{data!.bookings.map(b => <tr key={b.id}><td className="mono">{b.ref}</td><td>{b.listing?.title}</td><td>{shortDate(b.start_date)}–{shortDate(b.end_date)}</td><td>{inr(b.total)}</td><td><StatusPill s={b.status} /></td><td>{b.paid_at ? 'Yes' : '—'}</td></tr>)}</tbody></table></div>
        ) : <p className="muted">No bookings yet.</p>}
      </div>
    </>
  );
}

function ReviewCard({ l, onDone }: { l: Listing; onDone(): void }) {
  const { busy, run } = useAction();
  const [note, setNote] = useState('');
  const act = async (status: 'live' | 'rejected', ok: string) => { if (await run(() => api.moderate(l.id, status, note.trim() || undefined).then(() => true), ok)) onDone(); };
  return (
    <div className="req">
      <div className="row between"><b>{l.title}</b><span className="pill">{l.kind === 'caravan' ? 'Caravan' : 'Park'}</span></div>
      <div className="review-photos scroll-x">{l.photos.length ? l.photos.map(p => <img key={p.id} src={p.url} alt="" />) : <span className="muted small">No photos</span>}</div>
      <p className="meta">{l.place} · {l.region} · {inr(l.rate)} a night · host {l.host_name || '—'}</p>
      <p className="small">{l.summary || <i className="muted">No description</i>}</p>
      <p className="small muted">{l.kind === 'caravan' ? `${l.caravan_type}, sleeps ${l.sleeps}, ${l.gearbox}, ${l.fuel}, ${l.drive}. ${l.use_modes.join(' + ')}. ${l.features.join(', ')}` : `${l.place_kind}, ${l.spots} pitches. ${l.amenities.join(', ')}`}</p>
      <a className="link" href={href('l/' + l.id)}>Open the listing page</a>
      <label className="field"><span>Note to the host (shown if you ask for changes)</span><input type="text" value={note} maxLength={400} onChange={e => setNote(e.target.value)} placeholder="e.g. Please add a photo of the toilets" /></label>
      <div className="row gap"><button className="btn secondary grow" disabled={busy} onClick={() => act('rejected', 'Sent back to the host')}>Ask for changes</button><button className="btn primary grow" disabled={busy} onClick={() => act('live', 'Approved. It is live.')}>Approve</button></div>
    </div>
  );
}

// ---------- routes ----------
export function Routes() {
  return (
    <>
      <AppBar title="Tribe Routes" backTo={false} />
      <div className="note"><Icon name="route" size={18} /><p>Self-drive routes planned and driven by <b>Raw Expeditions</b>. Pick the suggested caravan, or any other, and stay at the parks on the way.</p></div>
      <div className="list">{ROUTES.map(r => (
        <a key={r.id} className="card card-wide" href={href('route/' + r.id)}>
          <div className="card-media short"><SceneOnly kind={r.scene} seed={r.id} h={160} /><span className="badge olive">Tribe Route</span><span className="card-seal"><Seal label="ROUTE" size={54} bottom="PLANNED BY US" /></span></div>
          <div className="card-body"><h3>{r.name}</h3><p className="meta">{r.days} days · {r.km.toLocaleString('en-IN')} km · {r.level} · {r.season}</p><p className="stops">{r.stops.slice(0, 5).join(' → ')}{r.stops.length > 5 ? ' …' : ''}</p></div>
        </a>))}
      </div>
    </>
  );
}

export function RouteDetail({ id }: { id: string }) {
  const r = ROUTES.find(x => x.id === id);
  const { data } = useLoad(() => api.listLive(), []);
  if (!r) return <div className="pad"><ErrorBox msg="Route not found." /></div>;
  const sampleVan = SAMPLE.caravans.find((c: any) => c.id === r.caravan);
  const van = (data || []).find(l => l.kind === 'caravan' && l.title === sampleVan?.name) || (data || []).find(l => l.kind === 'caravan');
  const parks = (data || []).filter(l => l.kind === 'park' && r.stops.some(s => l.place.includes(s) || l.title.includes(s)));
  return (
    <>
      <div className="hero-media"><SceneOnly kind={r.scene} seed={r.id} h={280} vehicle="motorhome" /><span className="hero-seal"><Seal label="ROUTE" size={96} bottom="PLANNED BY US" /></span>
        <button className="icon-btn float left" onClick={() => go('routes')} aria-label="Back"><Icon name="back" size={22} /></button></div>
      <div className="pad detail">
        <p className="eyebrow">Tribe Route · planned by Raw Expeditions</p>
        <h2 className="h-display">{r.name}</h2>
        <div className="specs">
          <div><Icon name="trips" size={20} /><b>{r.days}</b><small>Days</small></div>
          <div><Icon name="route" size={20} /><b>{r.km.toLocaleString('en-IN')}</b><small>km</small></div>
          <div><Icon name="compass" size={20} /><b>{r.level}</b><small>Level</small></div>
          <div><Icon name="clock" size={20} /><b>{r.season}</b><small>Season</small></div>
        </div>
        <p className="lead">{r.blurb}</p>
        <h3 className="h-sec">The way</h3>
        <ol className="timeline">{r.stops.map((s, i) => <li key={s}><span>{i + 1}</span><b>{s}</b>{parks.filter(p => p.place.includes(s) || p.title.includes(s)).map(p => <a key={p.id} className="link" href={href('l/' + p.id)}>Overnight at {p.title}</a>)}</li>)}</ol>
        {van && <><h3 className="h-sec">Suggested caravan</h3>
          <a className="mini wide" href={href('l/' + van.id)}><div className="mini-art"><Pic listing={van} h={120} w={240} /></div><div><b>{van.title}</b><small>{van.caravan_type} · sleeps {van.sleeps} · {inr(van.rate)} a night</small></div><Icon name="chevron" size={18} /></a></>}
      </div>
      <div className="cta-bar"><div><b>{r.days} days</b> <small>self drive</small><small className="muted block">Book the caravan, then the parks</small></div>
        {van ? <a className="btn primary" href={href('request/' + van.id)}>Start with the caravan</a> : <a className="btn primary" href={href('explore')}>Find a caravan</a>}</div>
    </>
  );
}

// ---------- profile ----------
export function Profile() {
  const { session, profile, refreshProfile, toast } = useApp();
  const { busy, run } = useAction();
  const [name, setName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone?.replace(/^\+91/, '') || '');
  const [city, setCity] = useState(profile?.city || '');
  const [theme, setThemeState] = useState<ThemePref>(getTheme);
  return (
    <>
      <div className="me-head"><span className="avatar big">{(profile?.full_name || session?.email || '?')[0].toUpperCase()}</span>
        <div><h2 className="h-display light">{profile?.full_name || 'Your profile'}</h2><p className="light-muted">{session?.email}</p></div></div>
      <div className="pad">
        <form onSubmit={async e => { e.preventDefault(); if (await run(() => api.updateProfile({ full_name: name.trim(), phone: toPhone(phone), city: city.trim() || null }), 'Saved')) refreshProfile(); }}>
          <label className="field"><span>Full name</span><input type="text" value={name} maxLength={120} onChange={e => setName(e.target.value)} /></label>
          <label className="field"><span>Mobile (WhatsApp)</span><div className="phone-in"><b>+91</b><input inputMode="tel" value={phone} onChange={e => setPhone(e.target.value.replace(/[^0-9 ]/g, ''))} /></div></label>
          <label className="field"><span>City</span><input type="text" value={city} maxLength={80} onChange={e => setCity(e.target.value)} /></label>
          <button className="btn primary block" disabled={busy}>Save</button>
        </form>
        <div className="field"><span>Appearance</span>
          <div className="seg-pills" role="radiogroup" aria-label="Appearance">{([['auto', 'Match phone'], ['day', 'Day'], ['night', 'Campfire (dark)']] as [ThemePref, string][]).map(([k, l]) => (
            <button key={k} role="radio" aria-checked={theme === k} className={theme === k ? 'on' : ''} onClick={() => { setTheme(k); setThemeState(k); }}>{l}</button>))}</div></div>
        <ul className="menu">
          <li><button onClick={() => go('saved')}><Icon name="star" size={22} /><span>Saved</span><Icon name="chevron" size={18} /></button></li>
          <li><button onClick={() => go('trips')}><Icon name="trips" size={22} /><span>Your trips</span><Icon name="chevron" size={18} /></button></li>
          <li><button onClick={() => go('host')}><Icon name="home" size={22} /><span>Hosting<small>{profile?.is_host ? 'Your listings and requests' : 'List a caravan or land'}</small></span><Icon name="chevron" size={18} /></button></li>
          {profile?.is_admin && <li><button onClick={() => go('admin')}><Icon name="shield" size={22} /><span>Admin</span><Icon name="chevron" size={18} /></button></li>}
          <li><button onClick={() => go('help')}><Icon name="help" size={22} /><span>Help and contact</span><Icon name="chevron" size={18} /></button></li>
          <li><button onClick={async () => { await api.signOut(); toast('Signed out'); go(''); }}><Icon name="switch" size={22} /><span>Sign out</span></button></li>
          {api.mode === 'demo' && <li><button onClick={resetDemo}><Icon name="rotate" size={22} /><span>Reset demo data<small>Removes everything you added in this browser</small></span></button></li>}
        </ul>
      </div>
    </>
  );
}

// ---------- help ----------
export function Help() {
  const support = import.meta.env.VITE_SUPPORT_WHATSAPP || '919015055636';
  const faqs: [string, string][] = SAMPLE.faqs?.length ? SAMPLE.faqs.map((f: any) => (Array.isArray(f) ? f : [f.q, f.a])) : [];
  return (
    <>
      <AppBar title="Help" />
      <div className="pad prose">
        <h2 className="h-display">Talk to a person</h2>
        <p>WhatsApp us 7 am – 11 pm, or email any time.</p>
        <div className="row gap wrap"><a className="btn primary" href={waLink(support, 'Hi, I have a question about The Caravan Tribe.')} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18} /> WhatsApp</a><a className="btn secondary" href="mailto:wishwas@rawexpeditions.com"><Icon name="mail" size={18} /> Email</a></div>

        <h3 className="h-sec">How booking works</h3>
        <ol><li>Send a request with your dates. Nothing is charged.</li><li>The host accepts or declines, usually within a day.</li><li>Once accepted, pay by UPI from the trip page. The host marks it paid and shares pickup details.</li><li>After the trip, the host marks it complete and you can leave a review.</li></ol>

        <h3 className="h-sec" id="hosting">How hosting works</h3>
        <ol><li>Create a listing with real photos and your nightly price.</li><li>Send it for review. Our team checks it, and may call or visit, before it goes live.</li><li>Accept or decline each request. Block dates you're not available.</li><li>When the traveller has paid, mark it paid; after the stay, mark it complete.</li></ol>

        {faqs.length > 0 && <><h3 className="h-sec">Questions</h3><div className="faqs">{faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></>}

        <h3 className="h-sec" id="terms">Terms (summary)</h3>
        <p className="muted">The Caravan Tribe is run by Raw Expeditions Pvt. Ltd. Hosts are responsible for their caravans and land being as described, legal to rent and insured. Travellers must hold a valid driving licence for self-drive caravans and follow the park code. Cancellations follow the option chosen at booking. Full terms will be published here before public launch.</p>
        <h3 className="h-sec" id="privacy">Privacy (summary)</h3>
        <p className="muted">We keep your email, name, phone and city to run bookings. Your phone is shared only with a host who accepts your request (and the traveller's with their host). We do not sell data. Ask us any time to see or delete your data: wishwas@rawexpeditions.com.</p>
      </div>
    </>
  );
}

// ---------- join the tribe: the traveller survey from the requirements ----------
const QS: { id: string; q: string; opts: string[]; multi?: boolean }[] = [
  { id: 'travelled', q: 'Have you travelled in a caravan or campervan before?', opts: ['Yes, in India', 'Yes, abroad', 'Not yet'] },
  { id: 'who', q: 'Who do you usually travel with?', opts: ['Solo', 'Partner', 'Family with kids', 'Friends', 'With pets'] },
  { id: 'where', q: 'Where would you go first?', opts: ['Himalaya', 'Rajasthan & Kutch', 'Goa & Konkan', 'Western Ghats', 'North East'], multi: true },
  { id: 'must', q: 'What must a caravan park have?', opts: ['Clean toilets', 'Showers', 'Power hookup', 'Fresh water', 'Security', 'Food nearby', 'WiFi', 'Pet friendly'], multi: true },
  { id: 'budget', q: 'What would you spend per night on a caravan?', opts: ['Under ₹4,000', '₹4,000–8,000', '₹8,000–15,000', 'Over ₹15,000'] },
  { id: 'length', q: 'How long would your trip be?', opts: ['Weekend', '3–5 days', 'A week', 'Two weeks or more'] },
];
export function Join() {
  const { busy, run } = useAction();
  const [a, setA] = useState<Record<string, string[]>>({});
  const [contact, setContact] = useState('');
  const [done, setDone] = useState(false);
  const pick = (id: string, o: string, multi?: boolean) => setA(x => { const cur = x[id] || []; return { ...x, [id]: multi ? (cur.includes(o) ? cur.filter(y => y !== o) : [...cur, o]) : [o] }; });
  const submit = async () => {
    const ok = await run(async () => {
      await api.submitSurvey(a);
      const c = contact.trim();
      if (c) await api.joinWaitlist(c.includes('@') ? { email: c, role: 'traveller' } : { phone: toPhone(c) || c, role: 'traveller' });
      return true;
    });
    if (ok) setDone(true);
  };
  if (done) return <div className="pad center"><Seal label="THE TRIBE" size={110} bottom="EST. IN BIR" /><h2 className="h-display">Thank you</h2><p className="lead">Your answers shape which parks and routes we open first.</p><a className="btn primary block" href={href('explore')}>Explore caravans</a></div>;
  return (
    <>
      <AppBar title="Join the tribe" />
      <div className="pad">
        <h2 className="h-display">Help us build it right</h2>
        <p className="muted">Six quick questions. Takes a minute.</p>
        {QS.map(q => (
          <div key={q.id} className="field"><span>{q.q}{q.multi ? ' (pick any)' : ''}</span>
            <div className="chips">{q.opts.map(o => <button key={o} className={'chip' + ((a[q.id] || []).includes(o) ? ' on' : '')} onClick={() => pick(q.id, o, q.multi)}>{o}</button>)}</div></div>
        ))}
        <label className="field"><span>Email or WhatsApp number, if you'd like updates (optional)</span><input type="text" value={contact} onChange={e => setContact(e.target.value)} /></label>
        <button className="btn primary block" disabled={busy || Object.keys(a).length < 3} onClick={submit}>Send</button>
        <p className="fine">Answer at least three to send.</p>
      </div>
    </>
  );
}
