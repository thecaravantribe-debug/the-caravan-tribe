import { useState } from 'react';
import { Icon, Pic, SceneOnly } from '../lib/art';
import { go, href, useAction, useApp, useLoad } from '../lib/app';
import { api } from '../lib/api';
import { inr, longDate, nightsBetween, shortDate, today } from '../lib/pricing';
import { AppBar, Calendar, Empty, ErrorBox, Loading, StatusPill } from '../components/ui';
import { waLink } from './Trips';
import type { Booking, Listing } from '../lib/types';

// Landing for people who haven't listed anything yet (and aren't signed in).
export function HostIntro() {
  return (
    <>
      <div className="role-hero"><SceneOnly kind="forest" seed="host" h={260} vehicle="campervan" /></div>
      <div className="pad">
        <p className="eyebrow">Host with the tribe</p>
        <h2 className="h-display">Earn from your caravan or your land</h2>
        <p className="lead">List free. You set the price and the dates, and you accept every request yourself. We check each listing before it goes live, and handle the traveller's payment.</p>
        <a className="role" href={href('host/new?kind=caravan')}><div className="role-art"><SceneOnly kind="mountain" seed="role-caravan" h={120} vehicle="motorhome" /></div><div><span className="eyebrow">Caravan owners</span><b>List a caravan</b><small>Campervans, motorhomes, trailers. Self drive, delivered, or both.</small></div></a>
        <a className="role" href={href('host/new?kind=park')}><div className="role-art"><SceneOnly kind="forest" seed="role-land" h={120} /></div><div><span className="eyebrow">Landowners and resorts</span><b>Open your land</b><small>Farms, orchards, campsites and parks with room for a caravan.</small></div></a>
        <h3 className="h-sec">What it costs</h3>
        <p className="muted">Listing is free. You set your nightly price; travellers pay that price plus a 7% Tribe service fee and GST on the fee. Requests show exactly what you receive.</p>
      </div>
    </>
  );
}

export function HostHome() {
  const { profile } = useApp();
  const { data, error, loading, reload } = useLoad(async () => {
    const [listings, requests] = await Promise.all([api.myListings(), api.hostRequests()]);
    return { listings, requests };
  }, []);
  if (loading && !data) return <Loading />;
  if (error) return <div className="pad"><ErrorBox msg={error} retry={reload} /></div>;
  const { listings, requests } = data!;
  if (!listings.length) return <HostIntro />;
  const pending = requests.filter(r => r.status === 'requested');
  const upcoming = requests.filter(r => r.status === 'accepted' && r.end_date >= today());
  const earned = requests.filter(r => r.paid_at).reduce((a, r) => a + hostShare(r), 0);
  return (
    <>
      <div className="p-head">
        <p className="eyebrow light">Hosting</p>
        <h2 className="h-display light">Namaste{profile?.full_name ? ', ' + profile.full_name.split(' ')[0] : ''}</h2>
        <div className="kpis">
          <div><small>New requests</small><b>{pending.length}</b></div>
          <div><small>Upcoming stays</small><b>{upcoming.length}</b></div>
          <div><small>Listings live</small><b>{listings.filter(l => l.status === 'live').length}</b></div>
          <div><small>Paid so far (your share)</small><b>{inr(earned)}</b></div>
        </div>
      </div>
      <div className="pad">
        <h3 className="h-sec left">Requests</h3>
        {requests.length ? requests.slice(0, 30).map(b => <RequestCard key={b.id} b={b} onChange={reload} />)
          : <Empty icon="inbox"><p>No requests yet. Once your listing is live, they appear here.</p></Empty>}

        <div className="row between"><h3 className="h-sec left">Your listings</h3><a className="btn secondary sm" href={href('host/new')}><Icon name="plus" size={16} /> Add</a></div>
        {listings.map(l => <ListingRow key={l.id} l={l} onChange={reload} />)}
      </div>
    </>
  );
}

// What the host receives: the stay lines (before the traveller's service fee and GST).
export function hostShare(b: Booking) {
  return b.quote.lines.filter(([t]) => !/service fee|GST/i.test(t)).reduce((a, [, v]) => a + v, 0);
}

function RequestCard({ b, onChange }: { b: Booking; onChange(): void }) {
  const { busy, run } = useAction();
  const [note, setNote] = useState('');
  const n = nightsBetween(b.start_date, b.end_date);
  const act = async (fn: () => Promise<void>, ok: string) => { if (await run(() => fn().then(() => true), ok)) onChange(); };
  return (
    <div className={'req' + (['declined', 'cancelled'].includes(b.status) ? ' declined' : '')}>
      <div className="row between"><b>{b.listing?.title}</b><StatusPill s={b.status} /></div>
      <div className="host"><span className="avatar">{(b.traveller?.full_name || '?')[0]}</span>
        <div><b>{b.traveller?.full_name || 'Traveller'}</b><small>{b.traveller?.city ? b.traveller.city + ' · ' : ''}{b.guests} guest{b.guests > 1 ? 's' : ''}{b.mode ? ' · ' + (b.mode === 'self_drive' ? 'Self drive' : 'Delivered') : ''}</small></div>
        {b.traveller?.phone && <a className="icon-btn" href={waLink(b.traveller.phone, `Hi ${b.traveller.full_name.split(' ')[0]}, about your Caravan Tribe request ${b.ref}`)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp traveller"><Icon name="chat" size={20} /></a>}
      </div>
      <p className="meta"><Icon name="trips" size={15} /> {longDate(b.start_date)} → {longDate(b.end_date)} · {n} night{n > 1 ? 's' : ''} · you receive <b>{inr(hostShare(b))}</b></p>
      {b.message && <blockquote className="review"><p>"{b.message}"</p></blockquote>}
      {b.status === 'requested' && <>
        <label className="field"><span>Note to the traveller (optional)</span><input type="text" maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="Pickup time, directions, or why you can't" /></label>
        <div className="row gap">
          <button className="btn secondary grow" disabled={busy} onClick={() => act(() => api.setBookingStatus(b.id, 'declined', note || undefined), 'Declined')}>Decline</button>
          <button className="btn primary grow" disabled={busy} onClick={() => act(() => api.setBookingStatus(b.id, 'accepted', note || undefined), 'Accepted. The traveller can now pay.')}>Accept</button>
        </div>
      </>}
      {b.status === 'accepted' && (
        <div className="row gap">
          {!b.paid_at ? <button className="btn secondary grow" disabled={busy} onClick={() => act(() => api.markPaid(b.id), 'Marked as paid')}>Payment received</button> : <span className="pill st-live">Paid</span>}
          {b.end_date <= today() && <button className="btn primary grow" disabled={busy} onClick={() => act(() => api.setBookingStatus(b.id, 'completed'), 'Trip completed')}>Trip completed</button>}
        </div>
      )}
      <small className="muted">Ref {b.ref} · requested {shortDate(b.created_at.slice(0, 10))}</small>
    </div>
  );
}

function ListingRow({ l, onChange }: { l: Listing; onChange(): void }) {
  const { busy, run } = useAction();
  const act = async (fn: () => Promise<void>, ok: string) => { if (await run(() => fn().then(() => true), ok)) onChange(); };
  return (
    <div className="card listing">
      <div className="card-media short"><Pic listing={l} h={160} /></div>
      <div className="card-body">
        <div className="row between"><h3>{l.title}</h3><StatusPill s={l.status} /></div>
        <p className="meta">{l.kind === 'caravan' ? `${l.caravan_type} · sleeps ${l.sleeps}` : `${l.place_kind} · ${l.spots} pitches`} · {inr(l.rate)} a night · {l.photos.length} photo{l.photos.length === 1 ? '' : 's'}</p>
        {l.status === 'rejected' && l.review_note && <div className="note"><Icon name="chat" size={18} /><p><b>From our team:</b> {l.review_note}</p></div>}
        {l.status === 'submitted' && <p className="fine">We're checking it. Usually within 2 working days; we may call to arrange a visit.</p>}
        {l.status === 'draft' && <p className="fine">Finish it and send it for review when ready.</p>}
        <div className="row gap wrap">
          <a className="btn secondary sm" href={href('host/edit/' + l.id)}>Edit</a>
          <a className="btn secondary sm" href={href('host/calendar/' + l.id)}>Calendar</a>
          {l.status === 'live' && <a className="btn ghost sm" href={href('l/' + l.id)}>View</a>}
          {l.status === 'live' && <button className="btn ghost sm" disabled={busy} onClick={() => act(() => api.setListingStatus(l.id, 'paused'), 'Paused. It no longer shows in search.')}>Pause</button>}
          {l.status === 'paused' && <button className="btn primary sm" disabled={busy} onClick={() => act(() => api.setListingStatus(l.id, 'live'), 'Live again')}>Make live</button>}
          {(l.status === 'draft' || l.status === 'rejected') && <button className="btn primary sm" disabled={busy} onClick={() => act(() => api.setListingStatus(l.id, 'submitted'), 'Sent for review')}>Send for review</button>}
        </div>
      </div>
    </div>
  );
}

export function HostCalendar({ id }: { id: string }) {
  const { run } = useAction();
  const { data, error, loading, reload } = useLoad(async () => {
    const [l, blocked, un] = await Promise.all([api.getListing(id), api.blockedDays(id), api.unavailableDays(id)]);
    return { l, blocked: new Set(blocked), booked: new Set(un.filter(d => !blocked.includes(d))) };
  }, [id]);
  const [busyDay, setBusyDay] = useState('');
  if (loading && !data) return <Loading />;
  if (error || !data?.l) return <div className="pad"><ErrorBox msg={error || 'Listing not found.'} retry={reload} /></div>;
  const toggle = async (day: string) => {
    setBusyDay(day);
    const on = !data.blocked.has(day);
    if ((await run(() => api.setBlocked(id, day, on).then(() => true))) !== undefined) {
      if (on) data.blocked.add(day); else data.blocked.delete(day);
    }
    setBusyDay('');
  };
  return (
    <>
      <AppBar title="Calendar" backTo="host" />
      <div className="pad">
        <p className="eyebrow">{data.l.title}</p>
        <h2 className="h-display">Block the days you're not available</h2>
        <p className="muted">Tap a day to block or unblock it. Accepted bookings are shown struck through and can't be changed here.</p>
        <div aria-busy={!!busyDay}><Calendar mode="toggle" unavailable={data.booked} marked={data.blocked} onPick={toggle} /></div>
        <div className="legend"><span><i className="lg-b" />Booked</span><span><i className="lg-x" />Blocked by you</span></div>
        <button className="btn primary block" onClick={() => go('host')}>Done</button>
      </div>
    </>
  );
}
