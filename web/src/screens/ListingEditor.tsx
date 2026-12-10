// One form for creating and editing a listing, in four short steps.
// Saves as a draft at each step, so nothing is lost if the host leaves halfway.
import { useEffect, useRef, useState } from 'react';
import { AMENITIES, AMENITY_ICON, CARAVAN_TYPES, FEATURE_IDEAS, Icon, PLACE_KINDS, REGIONS } from '../lib/art';
import { go, useAction, useApp, useLoad, type Route } from '../lib/app';
import { api } from '../lib/api';
import { inr, quote } from '../lib/pricing';
import { AppBar, ErrorBox, Loading, StatusPill } from '../components/ui';
import type { Kind, Listing, ListingDraft } from '../lib/types';

const blank = (kind: Kind): ListingDraft => kind === 'caravan'
  ? { kind, title: '', summary: '', region: '', place: '', rate: 6000, caravan_type: 'Campervan', sleeps: 2, gearbox: 'Manual', fuel: 'Diesel', drive: '2WD', use_modes: ['self_drive'], features: [], deposit: 10000 }
  : { kind, title: '', summary: '', region: '', place: '', rate: 1200, place_kind: 'Private land', spots: 4, amenities: ['Fresh water', 'Toilets'] };

export function ListingEditor({ id, route }: { id?: string; route: Route }) {
  const qKind = route.query.get('kind');
  const { data, error, loading, reload } = useLoad(() => (id ? api.getListing(id) : Promise.resolve(null)), [id]);
  if (!id && qKind !== 'caravan' && qKind !== 'park') return <PickKind />;
  if (id && loading && !data) return <Loading />;
  if (id && (error || !data)) return <div className="pad"><ErrorBox msg={error || 'Listing not found.'} retry={reload} /></div>;
  return <Form key={id || qKind} initial={data || null} kind={(data?.kind || qKind) as Kind} reload={reload} />;
}

function PickKind() {
  return (
    <>
      <AppBar title="New listing" backTo="host" />
      <div className="pad">
        <h2 className="h-display">What are you listing?</h2>
        <button className="opt sel" onClick={() => go('host/new?kind=caravan')}><Icon name="caravan" size={26} /><div><b>A caravan</b><small>Campervan, motorhome or trailer</small></div><Icon name="chevron" size={18} /></button>
        <button className="opt sel" onClick={() => go('host/new?kind=park')}><Icon name="land" size={26} /><div><b>Land or a park</b><small>Room for caravans to stay the night</small></div><Icon name="chevron" size={18} /></button>
      </div>
    </>
  );
}

function Form({ initial, kind, reload }: { initial: Listing | null; kind: Kind; reload(): void }) {
  const { busy, run } = useAction();
  const { profile, refreshProfile } = useApp();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<ListingDraft>(() => (initial ? { ...initial } : blank(kind)));
  const [savedId, setSavedId] = useState(initial?.id);
  const [photos, setPhotos] = useState(initial?.photos || []);
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof ListingDraft>(k: K, v: ListingDraft[K]) => setD(x => ({ ...x, [k]: v }));
  const toggle = (k: 'features' | 'amenities' | 'use_modes', v: string) => setD(x => { const a = (x[k] as string[]) || []; return { ...x, [k]: a.includes(v) ? a.filter(y => y !== v) : [...a, v] }; });
  const caravan = kind === 'caravan';
  const steps = caravan ? ['Basics', 'The caravan', 'Photos', 'Price'] : ['Basics', 'The place', 'Photos', 'Price'];
  const status = initial?.status || 'draft';
  const live = status === 'live' || status === 'paused';

  useEffect(() => { document.querySelector('#screen')?.scrollTo({ top: 0 }); }, [step]);

  const problems = (): string | null => {
    if (!d.title || d.title.trim().length < 3) return 'Give it a name (at least 3 letters).';
    if (!d.region) return 'Choose a region.';
    if (!d.place?.trim()) return caravan ? 'Where is it picked up from?' : 'Where is the place?';
    if (caravan && !d.use_modes?.length) return 'Choose self drive, delivery, or both.';
    if (!d.rate || d.rate < 300) return 'Set a nightly price of at least ₹300.';
    return null;
  };
  const save = async (andSubmit = false) => {
    const p = problems();
    if (p) { run(() => Promise.reject(new Error(p))); return null; }
    const payload: ListingDraft = { ...d, id: savedId, title: d.title!.trim(), place: d.place!.trim(), summary: (d.summary || '').trim() };
    delete (payload as any).status;
    const saved = await run(() => api.saveListing(payload));
    if (!saved) return null;
    setSavedId(saved.id); setPhotos(saved.photos);
    if (!profile?.is_host) refreshProfile();
    if (andSubmit && (saved.status === 'draft' || saved.status === 'rejected')) {
      if (!(await run(() => api.setListingStatus(saved.id, 'submitted').then(() => true), 'Sent for review'))) return null;
    }
    return saved;
  };
  // Steps 1 and 2 save a draft, so photos (step 3) always have a listing to attach to.
  const nextStep = async () => {
    if (step <= 1 && !(await save())) return;
    setStep(s => s + 1);
  };
  const upload = async (files: FileList | null) => {
    if (!files?.length || !savedId) return;
    for (const f of Array.from(files).slice(0, 12 - photos.length)) await run(() => api.uploadPhoto(savedId, f, photos.length + 1));
    const fresh = await api.getListing(savedId); if (fresh) setPhotos(fresh.photos);
  };
  const est = quote({ listing: { kind, title: d.title || '', rate: d.rate || 0 }, nights: 4 });

  return (
    <>
      <AppBar title={initial ? 'Edit listing' : caravan ? 'List your caravan' : 'Open your land'} backTo="host" right={initial ? <StatusPill s={status} /> : undefined} />
      <div className="pad editor">
        <div className="steps" aria-label={`Step ${step + 1} of 4`}>{steps.map((s, i) => <span key={s} className={i <= step ? 'on' : ''} />)}</div>
        <p className="eyebrow">Step {step + 1} of 4 · {steps[step]}</p>
        {live && <div className="note"><Icon name="bulb" size={18} /><p>Changing the name, type or place of a live listing sends it back for a quick review.</p></div>}

        {step === 0 && <>
          <h2 className="h-display">{caravan ? 'Tell travellers about it' : 'Tell travellers about your place'}</h2>
          <label className="field"><span>Name</span><input type="text" maxLength={80} value={d.title || ''} onChange={e => set('title', e.target.value)} placeholder={caravan ? 'e.g. Spiti Nomad' : 'e.g. Apple Orchard Halt'} /></label>
          <label className="field"><span>Region</span><select value={d.region || ''} onChange={e => set('region', e.target.value)}><option value="">Choose…</option>{REGIONS.map(r => <option key={r}>{r}</option>)}</select></label>
          <label className="field"><span>{caravan ? 'Pickup town' : 'Village / town, district, state'}</span><input type="text" maxLength={120} value={d.place || ''} onChange={e => set('place', e.target.value)} placeholder={caravan ? 'Manali, Himachal Pradesh' : 'Bir, Kangra, Himachal Pradesh'} /></label>
          <label className="field"><span>Describe it in a few lines</span><textarea rows={4} maxLength={400} value={d.summary || ''} onChange={e => set('summary', e.target.value)} placeholder={caravan ? 'What it is built for, what makes it comfortable' : 'The view, the ground, what is nearby'} /><small className="count-hint">{(d.summary || '').length}/400</small></label>
        </>}

        {step === 1 && caravan && <>
          <h2 className="h-display">The caravan</h2>
          <div className="field"><span>Type</span><div className="chips">{CARAVAN_TYPES.map(t => <button key={t} className={'chip' + (d.caravan_type === t ? ' on' : '')} onClick={() => set('caravan_type', t)}>{t}</button>)}</div></div>
          <div className="field"><span>Sleeps</span><div className="stepper inline"><button className="icon-btn" onClick={() => set('sleeps', Math.max(1, (d.sleeps || 2) - 1))} aria-label="Fewer"><Icon name="minus" size={18} /></button><b className="count">{d.sleeps}</b><button className="icon-btn" onClick={() => set('sleeps', Math.min(12, (d.sleeps || 2) + 1))} aria-label="More"><Icon name="plus" size={18} /></button></div></div>
          <div className="grid3">
            <label className="field"><span>Gearbox</span><select value={d.gearbox || ''} onChange={e => set('gearbox', e.target.value)}><option>Manual</option><option>Automatic</option><option>Not applicable (trailer)</option></select></label>
            <label className="field"><span>Fuel</span><select value={d.fuel || ''} onChange={e => set('fuel', e.target.value)}><option>Diesel</option><option>Petrol</option><option>CNG</option><option>Electric</option><option>Not applicable (trailer)</option></select></label>
            <label className="field"><span>Drive</span><select value={d.drive || ''} onChange={e => set('drive', e.target.value)}><option>2WD</option><option>4x4</option><option>Towed</option></select></label>
          </div>
          <div className="field"><span>How guests get it</span>
            {(['self_drive', 'delivered'] as const).map(m => (
              <button key={m} className={'opt sel' + (d.use_modes?.includes(m) ? ' on' : '')} onClick={() => toggle('use_modes', m)} aria-pressed={d.use_modes?.includes(m)}>
                <span className="check-box">{d.use_modes?.includes(m) && <Icon name="check" size={14} />}</span>
                <div><b>{m === 'self_drive' ? 'Self drive' : 'Delivered to a park'}</b><small>{m === 'self_drive' ? 'Guests pick it up and drive it' : 'You tow or drive it to their park and set it up'}</small></div></button>))}
          </div>
          <div className="field"><span>On board</span><div className="chips">{FEATURE_IDEAS.map(f => <button key={f} className={'chip' + (d.features?.includes(f) ? ' on' : '')} onClick={() => toggle('features', f)}>{f}</button>)}</div></div>
          <AddOwn onAdd={v => !d.features?.includes(v) && set('features', [...(d.features || []), v])} placeholder="Add something else on board" />
          {(d.features || []).filter(f => !FEATURE_IDEAS.includes(f)).length > 0 && <div className="chips mt-s">{(d.features || []).filter(f => !FEATURE_IDEAS.includes(f)).map(f => <button key={f} className="chip on" onClick={() => toggle('features', f)}>{f} ×</button>)}</div>}
        </>}

        {step === 1 && !caravan && <>
          <h2 className="h-display">The place</h2>
          <div className="field"><span>What kind of place</span><div className="chips">{PLACE_KINDS.map(t => <button key={t} className={'chip' + (d.place_kind === t ? ' on' : '')} onClick={() => set('place_kind', t)}>{t}</button>)}</div></div>
          <div className="field"><span>Caravan pitches</span><div className="stepper inline"><button className="icon-btn" onClick={() => set('spots', Math.max(1, (d.spots || 1) - 1))} aria-label="Fewer"><Icon name="minus" size={18} /></button><b className="count">{d.spots}</b><button className="icon-btn" onClick={() => set('spots', Math.min(200, (d.spots || 1) + 1))} aria-label="More"><Icon name="plus" size={18} /></button></div></div>
          <div className="field"><span>What's there</span>
            <div className="amen-grid pick">{AMENITIES.map(a => <button key={a} className={d.amenities?.includes(a) ? 'on' : ''} onClick={() => toggle('amenities', a)} aria-pressed={d.amenities?.includes(a)}><Icon name={AMENITY_ICON[a]} size={22} /><span>{a === 'Road access for big vehicles' ? 'Big-vehicle access' : a}</span></button>)}</div></div>
          <div className="grid2">
            <label className="field"><span>Latitude (optional)</span><input type="text" inputMode="decimal" value={d.lat ?? ''} onChange={e => set('lat', e.target.value === '' ? null : Number(e.target.value))} placeholder="32.04" /></label>
            <label className="field"><span>Longitude (optional)</span><input type="text" inputMode="decimal" value={d.lng ?? ''} onChange={e => set('lng', e.target.value === '' ? null : Number(e.target.value))} placeholder="76.72" /></label>
          </div>
          <p className="fine">Tip: in Google Maps, long-press your gate and copy the two numbers shown.</p>
        </>}

        {step === 2 && <>
          <h2 className="h-display">Photos</h2>
          <p className="muted">Real photos taken in daylight. Show the {caravan ? 'outside, the bed, the kitchen and the controls' : 'pitch, the view, the access road and the toilets'}. Up to 12.</p>
          <div className="photos">
            {photos.map(p => (
              <div key={p.id} className="ph"><img src={p.url} alt="" />
                <button className="ph-del" aria-label="Remove photo" onClick={async () => { if (await run(() => api.deletePhoto(p.id).then(() => true))) setPhotos(ps => ps.filter(x => x.id !== p.id)); }}><Icon name="trash" size={16} /></button></div>
            ))}
            {photos.length < 12 && <button className="ph add" disabled={busy || !savedId} onClick={() => file.current?.click()}><Icon name="camera" size={24} />{busy ? 'Uploading…' : 'Add photos'}</button>}
          </div>
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={e => { upload(e.target.files); e.target.value = ''; }} />
          {!photos.length && <p className="fine">You can send it for review without photos, but listings with photos get far more requests.</p>}
        </>}

        {step === 3 && <>
          <h2 className="h-display">Price</h2>
          <div className="rate">
            <span className="muted small">Your price per night</span>
            <div className="rate-row"><b>₹</b><input type="number" inputMode="numeric" min={300} max={200000} step={100} value={d.rate || ''} onChange={e => set('rate', Number(e.target.value))} aria-label="Price per night in rupees" /></div>
            <input type="range" min={caravan ? 2000 : 300} max={caravan ? 30000 : 6000} step={100} value={d.rate || 0} onChange={e => set('rate', Number(e.target.value))} aria-label="Price slider" />
          </div>
          {caravan && <label className="field"><span>Refundable deposit (₹, held at pickup)</span><input type="number" inputMode="numeric" min={0} max={100000} step={500} value={d.deposit ?? 0} onChange={e => set('deposit', Number(e.target.value))} /></label>}
          <div className="estimate">
            <p className="eyebrow">For a 4-night stay</p>
            <b>You receive {inr((d.rate || 0) * 4)}</b>
            <small>The traveller sees {inr(est.total)} — your price plus the 7% Tribe service fee and GST on that fee.</small>
          </div>
        </>}
      </div>
      <div className="cta-bar editor-bar">
        {step > 0 ? <button className="btn ghost" onClick={() => setStep(s => s - 1)}>Back</button> : <span />}
        <div className="row">
          {step < 3 && savedId && <button className="btn secondary" disabled={busy} onClick={async () => { if (await save()) { run(async () => undefined, 'Saved'); } }}>Save</button>}
          {step < 3 ? <button className="btn primary" disabled={busy} onClick={nextStep}>Next</button>
            : <button className="btn primary" disabled={busy} onClick={async () => { const s = await save(status === 'draft' || status === 'rejected'); if (s) { reload(); go('host'); } }}>{status === 'draft' || status === 'rejected' ? 'Send for review' : 'Save changes'}</button>}
        </div>
      </div>
    </>
  );
}

function AddOwn({ onAdd, placeholder }: { onAdd(v: string): void; placeholder: string }) {
  const [v, setV] = useState('');
  return (
    <form className="add-own" onSubmit={e => { e.preventDefault(); if (v.trim()) { onAdd(v.trim().slice(0, 40)); setV(''); } }}>
      <input type="text" value={v} onChange={e => setV(e.target.value)} placeholder={placeholder} maxLength={40} /><button className="btn secondary sm">Add</button>
    </form>
  );
}
