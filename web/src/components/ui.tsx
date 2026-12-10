import { useEffect, useRef, useState, type ReactNode } from 'react';
import { haptic, toggleSaved, useSaved } from '../lib/prefs';
import { AMENITY_ICON, Icon, Pic, Seal } from '../lib/art';
import { back, go, href } from '../lib/app';
import { addDays, fmtDay, inr, parseDay, quote, today } from '../lib/pricing';
import type { BookingStatus, Listing, ListingStatus } from '../lib/types';

export function AppBar({ title, backTo, right }: { title?: string; backTo?: string | false; right?: ReactNode }) {
  return (
    <header className="appbar">
      {backTo !== false ? <button className="icon-btn" onClick={() => (backTo ? go(backTo) : back(''))} aria-label="Back"><Icon name="back" size={22} /></button> : <span className="appbar-gap" />}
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

export function SaveButton({ id, title, className = '' }: { id: string; title: string; className?: string }) {
  const saved = useSaved().includes(id);
  return (
    <button type="button" className={'save-btn' + (saved ? ' on' : '') + (className ? ' ' + className : '')} aria-pressed={saved} aria-label={(saved ? 'Remove ' : 'Save ') + title}
      onClick={e => { e.preventDefault(); e.stopPropagation(); haptic(toggleSaved(id) ? 'success' : 'tap'); }}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></svg>
    </button>
  );
}

// All prices shown are all-in. Cards show the per-night share of a 4-night all-in total, and the total itself.
export function ListingCard({ l, nights = 4, variant }: { l: Listing; nights?: number; variant?: 'rail' }) {
  const q = quote({ listing: l, nights });
  const perNight = Math.round(q.total / nights);
  const where = l.kind === 'caravan' ? l.place.split(',')[0] : l.place.split(',').slice(-2)[0].trim();
  return (
    <a className={'card lcard' + (variant ? ' ' + variant : '')} href={href('l/' + l.id)} aria-label={l.title} onClick={() => haptic()}>
      <div className="card-media"><Pic listing={l} credit={!variant} />
        <span className="badge">{l.kind === 'caravan' ? l.caravan_type : l.place_kind}</span>
        <SaveButton id={l.id} title={l.title} />
        {l.is_sample && <span className="badge sample">Sample</span>}
      </div>
      <div className="card-body">
        <div className="row between"><p className="eyebrow">{where}</p><Stars rating={l.rating} count={l.review_count} /></div>
        <h3>{l.title}</h3>
        {l.kind === 'caravan'
          ? <p className="meta">Sleeps {l.sleeps} · {l.use_modes.map(m => (m === 'self_drive' ? 'Self drive' : 'Delivered')).join(' or ')}</p>
          : <p className="amen-row">{l.amenities.slice(0, 5).map(a => <span key={a} title={a}><Icon name={AMENITY_ICON[a] || 'check'} size={16} /></span>)}{l.amenities.length > 5 && <span className="muted">+{l.amenities.length - 5}</span>}{l.spots ? <span className="muted"> · {l.spots} pitches</span> : null}</p>}
        <p className="price"><b>{inr(perNight)}</b> <span>night, all-in</span></p>
        <small className="price-sub">{inr(q.total)} for {nights} nights incl. fees and GST</small>
      </div>
    </a>
  );
}

export function SkeletonCards({ n = 3, rail }: { n?: number; rail?: boolean }) {
  return <>{Array.from({ length: n }, (_, i) => (
    <div key={i} className={'card lcard skel' + (rail ? ' rail' : '')} aria-hidden="true"><div className="card-media" /><div className="card-body"><i style={{ width: '40%' }} /><i style={{ width: '75%', height: 18 }} /><i style={{ width: '55%' }} /><i style={{ width: '35%', height: 16 }} /></div></div>
  ))}</>;
}

// Horizontal, swipeable row of cards on phones; a grid on wide screens.
export function Rail({ children, label }: { children: ReactNode; label: string }) {
  return <div className="rail-row" role="list" aria-label={label}>{children}</div>;
}

// Swipeable photo gallery with dots. Falls back to the illustration when there are no photos.
export function Gallery({ listing, h = 320 }: { listing: Listing; h?: number }) {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const photos = listing.photos;
  if (photos.length <= 1) return <Pic listing={listing} h={h} credit eager w={1400} />;
  const goTo = (n: number) => { const el = ref.current; if (el) el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' }); };
  return (
    <div className="gallery">
      <div className="gallery-track" ref={ref} onScroll={e => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / el.clientWidth)); }}>
        {photos.map((p, n) => <div key={p.id} className="gallery-slide"><Pic listing={{ ...listing, photos: [p] }} h={h} credit eager={n === 0} w={1400} /></div>)}
      </div>
      <div className="gallery-dots" role="tablist" aria-label="Photos">{photos.map((p, n) => <button key={p.id} role="tab" aria-selected={n === i} aria-label={`Photo ${n + 1} of ${photos.length}`} className={n === i ? 'on' : ''} onClick={() => goTo(n)} />)}</div>
      <span className="gallery-count">{i + 1} / {photos.length}</span>
    </div>
  );
}

// Bottom sheet on phones, centred panel on wide screens.
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose(): void; title: string; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <div className="sheet-grab" aria-hidden="true" />
        <header className="sheet-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" size={20} /></button></header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </div>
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
