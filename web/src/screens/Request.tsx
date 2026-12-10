import { useEffect, useMemo, useState } from 'react';
import { Icon, Pic } from '../lib/art';
import { go, useAction, useApp, useLoad } from '../lib/app';
import { api } from '../lib/api';
import { ADDONS, CANCEL, inr, longDate, nightsBetween, quote, shortDate } from '../lib/pricing';
import { AppBar, Calendar, ErrorBox, hasTakenBetween, Loading } from '../components/ui';
import type { CancelPolicy, UseMode } from '../lib/types';

interface Draft { start?: string; end?: string; guests: number; mode: UseMode | null; deliverTo: string; cancel: CancelPolicy; addons: string[]; message: string }
const draftKey = (id: string) => 'tct-draft-' + id;

export function Request({ id }: { id: string }) {
  const { session, needSignIn } = useApp();
  const { busy, run } = useAction();
  const { data, error, loading, reload } = useLoad(async () => {
    const l = await api.getListing(id);
    const [un, parks] = l ? await Promise.all([api.unavailableDays(id), l.kind === 'caravan' && l.use_modes.includes('delivered') ? api.listLive({ kind: 'park' }) : Promise.resolve([])]) : [[], []];
    return { l, un: new Set(un), parks };
  }, [id]);
  const [d, setD] = useState<Draft>(() => {
    try { const s = sessionStorage.getItem(draftKey(id)); if (s) return JSON.parse(s); } catch { /* ignore */ }
    return { guests: 2, mode: null, deliverTo: '', cancel: 'standard', addons: [], message: '' };
  });
  useEffect(() => { try { sessionStorage.setItem(draftKey(id), JSON.stringify(d)); } catch { /* ignore */ } }, [d, id]);
  const l = data?.l;
  useEffect(() => { if (l && !d.mode && l.kind === 'caravan') setD(x => ({ ...x, mode: l.use_modes[0] || 'self_drive', guests: Math.min(x.guests, l.sleeps || 2) })); }, [l]); // eslint-disable-line react-hooks/exhaustive-deps

  const nights = d.start && d.end ? nightsBetween(d.start, d.end) : 0;
  const deliverTo = data?.parks.find(p => p.id === d.deliverTo) || null;
  const q = useMemo(() => (l ? quote({ listing: l, nights: nights || 1, mode: d.mode, deliverTo, cancel: d.cancel, addons: d.addons }) : null), [l, nights, d, deliverTo]);

  if (loading && !data) return <Loading />;
  if (error) return <div className="pad"><ErrorBox msg={error} retry={reload} /></div>;
  if (!l) return <div className="pad"><ErrorBox msg="This listing isn't taking requests right now." /></div>;
  if (l.is_sample && api.mode === 'supabase') return <><AppBar title="Request" backTo={'l/' + id} /><div className="pad"><ErrorBox msg="This is an example listing, so it can't be booked. Real caravans and parks open soon." /><a className="btn secondary block" href="#/join">Get notified</a></div></>;
  if (session?.userId === l.host_id) return <><AppBar title="Request" /><div className="pad"><ErrorBox msg="This is your own listing, so you can't book it." /></div></>;

  const pick = (day: string) => setD(x => {
    if (!x.start || x.end || day <= x.start) return { ...x, start: day, end: undefined };
    if (hasTakenBetween(data!.un, x.start, day)) return { ...x, start: day, end: undefined };
    if (nightsBetween(x.start, day) > 60) return x;
    return { ...x, end: day };
  });
  const caravan = l.kind === 'caravan';
  const maxGuests = caravan ? l.sleeps || 2 : 6;
  const needPark = caravan && d.mode === 'delivered' && !d.deliverTo;
  const ready = !!(d.start && d.end) && !needPark;

  const submit = async () => {
    if (!ready || !q) return;
    if (needSignIn('request/' + id)) return;
    const b = await run(() => api.requestBooking({
      listing_id: l.id, start_date: d.start!, end_date: d.end!, guests: d.guests, mode: caravan ? d.mode : null, deliver_to: caravan && d.mode === 'delivered' ? d.deliverTo : null,
      cancel_policy: d.cancel, addons: d.addons, message: d.message.trim(), quote: { lines: q.lines, total: q.total },
    }), 'Request sent');
    if (b) { try { sessionStorage.removeItem(draftKey(id)); } catch { /* ignore */ } go('trip/' + b.id); }
  };

  return (
    <>
      <AppBar title="Request to book" backTo={'l/' + id} />
      <div className="pad">
        <div className="summary-chip"><Pic listing={l} h={120} w={240} /><div><small className="eyebrow">{caravan ? l.caravan_type : 'Park pitch'}</small><b>{l.title}</b></div></div>
        {l.is_sample && <div className="note"><Icon name="bulb" size={18} /><p>This is a sample listing. You can try the whole request, but no real host will receive it.</p></div>}

        <h3 className="h-sec">Dates</h3>
        <Calendar unavailable={data!.un} start={d.start} end={d.end} onPick={pick} />
        <div className="legend"><span><i className="lg-b" />Booked</span><span><i className="lg-s" />Your dates</span></div>
        <p className="muted small">{d.start ? `Check-in ${longDate(d.start)}` : 'Tap your check-in day'}{d.end ? ` → check-out ${longDate(d.end)} · ` : d.start ? ' → now tap check-out' : ''}{d.end && <b>{nights} night{nights > 1 ? 's' : ''}</b>}</p>

        <div className="stepper"><div><b>Guests</b><small>{caravan ? `Sleeps ${l.sleeps}` : 'Per pitch, up to 6'}</small></div>
          <button className="icon-btn" onClick={() => setD(x => ({ ...x, guests: Math.max(1, x.guests - 1) }))} aria-label="Fewer guests"><Icon name="minus" size={18} /></button>
          <b className="count">{d.guests}</b>
          <button className="icon-btn" onClick={() => setD(x => ({ ...x, guests: Math.min(maxGuests, x.guests + 1) }))} aria-label="More guests"><Icon name="plus" size={18} /></button></div>

        {caravan && <>
          <h3 className="h-sec">How you'll get it</h3>
          <div className="options">{l.use_modes.map(m => (
            <button key={m} className={'opt sel' + (d.mode === m ? ' on' : '')} onClick={() => setD(x => ({ ...x, mode: m }))}>
              <Icon name={m === 'self_drive' ? 'key' : 'truck'} size={22} />
              <div><b>{m === 'self_drive' ? 'Self drive' : 'Delivered to a park'}</b><small>{m === 'self_drive' ? `Pick up in ${l.place.split(',')[0]}` : 'Pick a park, it is set up for you'}</small></div><span className="radio" /></button>))}
          </div>
          {d.mode === 'delivered' && (
            <label className="field"><span>Deliver to</span>
              <select value={d.deliverTo} onChange={e => setD(x => ({ ...x, deliverTo: e.target.value }))}>
                <option value="">Choose a park…</option>
                {data!.parks.map(p => <option key={p.id} value={p.id}>{p.title} — {inr(p.rate)}/night</option>)}
              </select></label>
          )}
        </>}

        <h3 className="h-sec">Cancellation</h3>
        <div className="tiers">{(Object.keys(CANCEL) as CancelPolicy[]).map(k => (
          <button key={k} className={'tier' + (d.cancel === k ? ' on' : '')} onClick={() => setD(x => ({ ...x, cancel: k }))}>
            <span className="radio" /><div><b>{CANCEL[k].label}</b><small>{d.start ? CANCEL[k].describe(d.start) : 'Pick dates to see the exact deadlines.'}</small></div><span className="delta">{CANCEL[k].delta}</span></button>))}
        </div>

        <h3 className="h-sec">Add anything?</h3>
        <p className="muted small">All optional. Nothing is added unless you tick it.</p>
        <div className="addons">{ADDONS.filter(a => caravan || !a.caravanOnly).map(a => {
          const on = d.addons.includes(a.id);
          return (
            <button key={a.id} className={'addon' + (on ? ' on' : '')} aria-pressed={on} onClick={() => setD(x => ({ ...x, addons: on ? x.addons.filter(y => y !== a.id) : [...x.addons, a.id] }))}>
              <span className="check-box">{on && <Icon name="check" size={14} />}</span><div><b>{a.label}</b><small>{a.perNight ? 'per night' : 'per trip'}</small></div><span className="amt">{inr(a.price)}</span></button>);
        })}</div>

        <label className="field"><span>Message to the host (optional)</span>
          <textarea rows={3} maxLength={1000} placeholder="Who's coming, where you're headed, any questions" value={d.message} onChange={e => setD(x => ({ ...x, message: e.target.value }))} /></label>

        {q && d.end && <>
          <h3 className="h-sec">Price details</h3>
          <dl className="bill">{q.lines.map(([t, v], i) => <div key={i}><dt>{t}</dt><dd>{v < 0 ? '−' + inr(-v) : inr(v)}</dd></div>)}<div className="total"><dt>Total (INR)</dt><dd>{inr(q.total)}</dd></div></dl>
        </>}
        {caravan && l.deposit > 0 && <div className="deposit"><Icon name="rupee" size={18} /><p><b>Plus a refundable {inr(l.deposit)} deposit</b> held at pickup, not charged now.</p></div>}
        {caravan && d.mode === 'self_drive' && <div className="note"><Icon name="shield" size={18} /><p>The host checks your driving licence and ID at pickup. That is the only reason they ask.</p></div>}
        <div className="note"><Icon name="lock" size={18} /><p><b>You won't pay anything yet.</b> The host accepts or declines, usually within a day. Then you pay by UPI and get the pickup details.</p></div>
      </div>
      <div className="cta-bar">
        <div><b>{q && d.end ? inr(q.total) : '—'}</b> <small>total</small><small className="muted block">{d.start && d.end ? `${shortDate(d.start)} → ${shortDate(d.end)} · nothing to pay now` : 'Pick your dates'}</small></div>
        <button className="btn primary" disabled={!ready || busy} onClick={submit}>{busy ? 'Sending…' : session ? 'Send request' : 'Sign in to send'}</button>
      </div>
    </>
  );
}
