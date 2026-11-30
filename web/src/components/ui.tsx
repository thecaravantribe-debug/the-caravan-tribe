import { useState, type ReactNode } from 'react';
import { AMENITY_ICON, Icon, Pic, Seal } from '../lib/art';
import { back, href } from '../lib/app';
import { addDays, fmtDay, inr, parseDay, quote, today } from '../lib/pricing';
import type { BookingStatus, Listing, ListingStatus } from '../lib/types';

export function AppBar({ title, backTo, right }: { title?: string; backTo?: string | false; right?: ReactNode }) {
  return (
    <header className="appbar">
      {backTo !== false ? <button className="icon-btn" onClick={() => back(backTo || '')} aria-label="Back"><Icon name="back" size={22} /></button> : <span className="appbar-gap" />}
      <h1>{title || ''}</h1>
      {right || <span className="appbar-gap" />}
    </header>
  );
}

export function Stars({ rating, count }: { rating: number | null; count: number }) {
  if (rating == null || !count) return <span className="rating new">New</span>;
  return <span className="rating"><Icon name="star" size={14} extra="fill" /> {rating.toFixed(1)} <span className="muted">({count})</span></span>;
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return <div className="loading" role="status"><span className="spinner" aria-hidden="true" />{label}…</div>;
}
export function ErrorBox({ msg, retry }: { msg: string; retry?: () => void }) {
  return <div className="empty-card err"><Icon name="sos" size={26} /><p>{msg}</p>{retry && <button className="btn secondary" onClick={retry}>Try again</button>}</div>;
}
export function Empty({ icon = 'search', children, action }: { icon?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty-card">
      <svg className="contour-bg" aria-hidden="true"><rect width="100%" height="100%" fill="url(#tct-contour)" /></svg>
      <Icon name={icon} size={28} /><div>{children}</div>{action}
    </div>
  );
}

const STATUS_TEXT: Record<BookingStatus | ListingStatus, string> = {
  requested: 'Waiting for host', accepted: 'Accepted', declined: 'Declined', cancelled: 'Cancelled', completed: 'Completed',
  draft: 'Draft', submitted: 'In review', live: 'Live', paused: 'Paused', rejected: 'Needs changes',
};
export function StatusPill({ s }: { s: BookingStatus | ListingStatus }) {
  return <span className={'pill st-' + s}>{STATUS_TEXT[s]}</span>;
}

export function ListingCard({ l, nights = 4 }: { l: Listing; nights?: number }) {
  const q = quote({ listing: l, nights });
  const where = l.kind === 'caravan' ? l.place.split(',')[0] : l.place.split(',').slice(-1)[0].trim();
  return (
    <a className="card" href={href('l/' + l.id)} aria-label={l.title}>
      <div className="card-media"><Pic listing={l} credit />
        <span className="badge">{l.kind === 'caravan' ? l.caravan_type : l.place_kind}</span>
        {l.is_sample && <span className="badge sample">Sample</span>}
        {l.kind === 'park' && l.spots ? <span className="spots">{l.spots} pitches</span> : null}
      </div>
      <div className="card-body">
        <div className="row between"><p className="eyebrow">{where}</p><Stars rating={l.rating} count={l.review_count} /></div>
        <h3>{l.title}</h3>
        {l.kind === 'caravan'
          ? <p className="meta"><Icon name="bed" size={15} /> Sleeps {l.sleeps} · {l.use_modes.map(m => (m === 'self_drive' ? 'Self drive' : 'Delivered')).join(' or ')}</p>
          : <p className="amen-row">{l.amenities.slice(0, 6).map(a => <span key={a} title={a}><Icon name={AMENITY_ICON[a] || 'check'} size={16} /></span>)}{l.amenities.length > 6 && <span className="muted">+{l.amenities.length - 6}</span>}</p>}
        <div className="allin"><b>{inr(q.total)} <small>total</small></b><small>{nights} nights · {inr(l.rate)} a night · fees and GST included</small></div>
      </div>
    </a>
  );
}

// Month calendar. mode "range": pick check-in then check-out. mode "toggle": tap days on/off (host blocking).
export function Calendar({ unavailable, start, end, onPick, mode = 'range', marked, months = 12 }: {
  unavailable: Set<string>; start?: string; end?: string; onPick(day: string): void; mode?: 'range' | 'toggle'; marked?: Set<string>; months?: number;
}) {
  const t = today();
  const [offset, setOffset] = useState(() => (start ? monthDiff(t, start) : 0));
  const first = firstOfMonth(t, offset);
  const d0 = parseDay(first), y = d0.getUTCFullYear(), m = d0.getUTCMonth();
  const daysIn = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lead = (d0.getUTCDay() + 6) % 7; // Monday first
  const cells: ReactNode[] = Array.from({ length: lead }, (_, i) => <span key={'b' + i} />);
  for (let i = 1; i <= daysIn; i++) {
    const day = fmtDay(new Date(Date.UTC(y, m, i)));
    const past = day < t, off = unavailable.has(day);
    const inR = mode === 'range' && start && end && day > start && day < end;
    const edge = mode === 'range' && (day === start || day === end);
    const on = mode === 'toggle' && marked?.has(day);
    // In range mode a booked night can still be a check-out day (the guest leaves that morning).
    const canCheckout = mode === 'range' && start && !end && day > start && off && !hasTakenBetween(unavailable, start, day);
    const disabled = past || (mode === 'range' && off && !canCheckout) || (mode === 'toggle' && off && !on);
    cells.push(
      <button key={day} type="button" className={'day' + (off && !canCheckout && !on ? ' off' : '') + (inR ? ' in' : '') + (edge ? ' edge' : '') + (on ? ' blocked' : '') + (past ? ' past' : '')}
        disabled={disabled} onClick={() => onPick(day)} aria-pressed={mode === 'toggle' ? !!on : undefined}
        aria-label={`${i} ${MONTH_NAMES[m]}${off ? ', unavailable' : ''}`}>{i}</button>,
    );
  }
  return (
    <div className="calendar">
      <div className="cal-nav">
        <button type="button" className="icon-btn" onClick={() => setOffset(o => Math.max(0, o - 1))} disabled={offset === 0} aria-label="Previous month"><Icon name="back" size={18} /></button>
        <b>{MONTH_NAMES[m]} {y}</b>
        <button type="button" className="icon-btn" onClick={() => setOffset(o => Math.min(months - 1, o + 1))} disabled={offset >= months - 1} aria-label="Next month"><span style={{ display: 'inline-flex', transform: 'rotate(180deg)' }}><Icon name="back" size={18} /></span></button>
      </div>
      <div className="cal-head">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="cal">{cells}</div>
    </div>
  );
}
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function firstOfMonth(t: string, offset: number) { const d = parseDay(t); return fmtDay(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1))); }
function monthDiff(a: string, b: string) { const x = parseDay(a), y = parseDay(b); return Math.max(0, (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + y.getUTCMonth() - x.getUTCMonth()); }
export function hasTakenBetween(un: Set<string>, start: string, end: string) { for (let d = start; d < end; d = addDays(d, 1)) if (un.has(d)) return true; return false; }

export function TrustBlock({ caravan }: { caravan: boolean }) {
  return (
    <div className="trust" aria-label="Why you can trust this booking">
      <div className="trust-seal"><Seal label={caravan ? 'INSPECTED' : 'VISITED'} size={56} /><b>{caravan ? 'Checked by Raw Expeditions' : 'Visited by Raw Expeditions'}</b><small>{caravan ? 'RC, insurance and a road test before it goes live' : 'Access, level ground and listed hookups checked'}</small></div>
      <div><Icon name="chat" size={20} /><b>Real people</b><small>WhatsApp support, 7 am – 11 pm</small></div>
      <div><Icon name="calendarCheck" size={20} /><b>Request first</b><small>Nothing to pay until the host accepts</small></div>
      <div><Icon name="doc" size={20} /><b>GST invoice</b><small>From Raw Expeditions Pvt. Ltd.</small></div>
    </div>
  );
}
