import { useState } from 'react';
import { Icon, Pic } from '../lib/art';
import { href, useAction, useApp, useLoad } from '../lib/app';
import { api } from '../lib/api';
import { CANCEL, inr, longDate, nightsBetween, shortDate, today } from '../lib/pricing';
import { AppBar, Empty, ErrorBox, Loading, StatusPill } from '../components/ui';
import type { Booking } from '../lib/types';

const PAY_UPI = import.meta.env.VITE_PAY_UPI_ID || '';
const PAY_NAME = import.meta.env.VITE_PAY_NAME || 'Raw Expeditions Pvt Ltd';
const SUPPORT = import.meta.env.VITE_SUPPORT_WHATSAPP || '919015055636';
export const waLink = (phone: string, text: string) => `https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(text)}`;

export function Trips() {
  const { session } = useApp();
  const { data, error, loading, reload } = useLoad(() => (session ? api.myTrips() : Promise.resolve([])), [session?.userId]);
  const t = today();
  const upcoming = (data || []).filter(b => ['requested', 'accepted'].includes(b.status) && b.end_date >= t);
  const past = (data || []).filter(b => !upcoming.includes(b));
  return (
    <>
      <AppBar title="Your trips" backTo={false} />
      <div className="pad">
        {error ? <ErrorBox msg={error} retry={reload} /> : loading && !data ? <Loading /> : <>
          <h3 className="h-sec left">Upcoming</h3>
          {upcoming.length ? upcoming.map(b => <TripRow key={b.id} b={b} />) : <Empty icon="trips" action={<a className="btn primary" href={href('explore')}>Find a caravan</a>}><p>No trips planned yet.</p></Empty>}
          {past.length > 0 && <><h3 className="h-sec left">Past and cancelled</h3>{past.map(b => <TripRow key={b.id} b={b} />)}</>}
        </>}
      </div>
    </>
  );
}

function TripRow({ b }: { b: Booking }) {
  return (
    <a className="trip" href={href('trip/' + b.id)}>
      {b.listing && <div className="mini-art"><Pic listing={{ ...b.listing, region: '', caravan_type: null, is_sample: false }} h={120} w={240} /></div>}
      <div className="grow"><b>{b.listing?.title || 'Listing'}</b><small>{shortDate(b.start_date)} → {shortDate(b.end_date)} · {inr(b.total)}</small></div>
      <StatusPill s={b.status} />
    </a>
  );
}

export function Trip({ id }: { id: string }) {
  const { session } = useApp();
  const { busy, run } = useAction();
  const { data, error, loading, reload } = useLoad(() => (session ? api.myTrips() : Promise.resolve([])), [session?.userId, id]);
  if (loading && !data) return <Loading />;
  if (error) return <div className="pad"><ErrorBox msg={error} retry={reload} /></div>;
  const b = data?.find(x => x.id === id);
  if (!b) return <div className="pad"><ErrorBox msg="Trip not found." /></div>;
  const n = nightsBetween(b.start_date, b.end_date);
  const cancel = async () => {
    if (!confirmInline()) return;
    if (await run(() => api.setBookingStatus(b.id, 'cancelled').then(() => true), 'Booking cancelled')) reload();
  };
  const upi = PAY_UPI && `upi://pay?pa=${encodeURIComponent(PAY_UPI)}&pn=${encodeURIComponent(PAY_NAME)}&am=${b.total}&cu=INR&tn=${encodeURIComponent(b.ref)}`;

  return (
    <>
      <AppBar title={b.ref} backTo="trips" />
      <div className="pad">
        <div className="ticket big">
          <div className="row between"><small className="eyebrow">Booking</small><b className="mono">{b.ref}</b></div>
          <h3><a href={href('l/' + b.listing_id)}>{b.listing?.title}</a></h3>
          <p className="meta">{longDate(b.start_date)} → {longDate(b.end_date)} · {n} night{n > 1 ? 's' : ''} · {b.guests} guest{b.guests > 1 ? 's' : ''}</p>
          <div className="tear" />
          <div className="row between"><span>Total</span><b>{inr(b.total)}</b></div>
          <div className="row between"><span>Status</span><StatusPill s={b.status} /></div>
        </div>

        <ol className="progress" aria-label="Progress">
          {[['Request sent', true], ['Host accepted', ['accepted', 'completed'].includes(b.status)], ['Paid', !!b.paid_at || b.status === 'completed'], ['Trip done', b.status === 'completed']].map(([t, on]) => (
            <li key={t as string} className={on ? 'on' : ''}><span />{t as string}</li>
          ))}
        </ol>

        {b.status === 'requested' && <div className="note"><Icon name="clock" size={18} /><p>Waiting for the host to accept. You'll see it here; nothing to pay yet.</p></div>}
        {b.status === 'declined' && <div className="note"><Icon name="close" size={18} /><p>The host couldn't take this booking{b.host_note ? `: "${b.host_note}"` : '.'} <a className="link inline" href={href('explore')}>Find another</a></p></div>}
        {b.host_note && b.status !== 'declined' && <blockquote className="review"><p>"{b.host_note}"</p><footer>From your host</footer></blockquote>}

        {b.status === 'accepted' && !b.paid_at && (
          <div className="pay-box">
            <p className="eyebrow">Next: pay to confirm</p>
            <h3>Pay {inr(b.total)} by UPI</h3>
            {upi ? <>
              <a className="btn primary block" href={upi}>Open my UPI app</a>
              <p className="fine">Paying to <b>{PAY_UPI}</b> ({PAY_NAME}). Use reference <b className="mono">{b.ref}</b>. On a computer? Pay from your phone's UPI app to this ID.</p>
            </> : <p className="muted small">We'll send you a UPI payment link on WhatsApp shortly.</p>}
            <a className="btn secondary block" href={waLink(SUPPORT, `Hi, I'd like to pay for booking ${b.ref} (${inr(b.total)}).`)} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18} /> Ask on WhatsApp</a>
            <p className="fine">The host marks the booking paid once the money arrives. GST invoice from Raw Expeditions Pvt. Ltd.</p>
          </div>
        )}
        {b.paid_at && b.status === 'accepted' && <div className="note ok"><Icon name="check" size={18} /><p><b>Paid.</b> You're all set. Pickup and directions come from your host.</p></div>}

        {(b.status === 'accepted' || b.status === 'completed') && b.host && (
          <><h3 className="h-sec">Your host</h3>
            <div className="host"><span className="avatar">{(b.host.full_name || 'H')[0]}</span><div><b>{b.host.full_name}</b><small>{b.host.phone || 'Phone not added yet'}</small></div>
              {b.host.phone && <a className="icon-btn" href={waLink(b.host.phone, `Hi, this is about Caravan Tribe booking ${b.ref}.`)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp host"><Icon name="chat" size={20} /></a>}</div></>
        )}

        <h3 className="h-sec">Price details</h3>
        <dl className="bill">{b.quote.lines.map(([t, v], i) => <div key={i}><dt>{t}</dt><dd>{v < 0 ? '−' + inr(-v) : inr(v)}</dd></div>)}<div className="total"><dt>Total (INR)</dt><dd>{inr(b.total)}</dd></div></dl>
        <p className="fine">Cancellation: <b>{CANCEL[b.cancel_policy].label}</b>. {CANCEL[b.cancel_policy].describe(b.start_date)}</p>

        {b.status === 'completed' && !b.reviewed && <ReviewForm b={b} onDone={reload} />}
        {b.status === 'completed' && b.reviewed && <div className="note ok"><Icon name="star" size={18} /><p>Thanks for your review.</p></div>}

        {['requested', 'accepted'].includes(b.status) && <button className="btn ghost block" disabled={busy} onClick={cancel}>Cancel this booking</button>}
        <a className="btn ghost block" href={waLink(SUPPORT, `Help with booking ${b.ref}`)} target="_blank" rel="noopener noreferrer">Get help with this trip</a>
      </div>
    </>
  );
}

// Plain confirm keeps the flow simple; cancelling is the only destructive traveller action.
function confirmInline() { return window.confirm('Cancel this booking? Refunds follow the cancellation option you picked.'); }

function ReviewForm({ b, onDone }: { b: Booking; onDone(): void }) {
  const { busy, run } = useAction();
  const [stars, setStars] = useState(0);
  const [likes, setLikes] = useState<string[]>([]);
  const [body, setBody] = useState('');
  const opts = ['Clean', 'As described', 'Great host', 'Easy pickup', 'Beautiful spot', 'Good hookups', 'Quiet'];
  return (
    <div className="review-form">
      <h3 className="h-sec">How was it?</h3>
      <div className="star-pick" role="radiogroup" aria-label="Stars">{[1, 2, 3, 4, 5].map(s => <button key={s} role="radio" aria-checked={stars === s} className={s <= stars ? 'on' : ''} onClick={() => setStars(s)} aria-label={`${s} star${s > 1 ? 's' : ''}`}>★</button>)}</div>
      <div className="chips">{opts.map(o => <button key={o} className={'chip' + (likes.includes(o) ? ' on' : '')} onClick={() => setLikes(l => (l.includes(o) ? l.filter(x => x !== o) : [...l, o]))}>{o}</button>)}</div>
      <label className="field"><span>A few words for the next traveller (optional)</span><textarea rows={3} maxLength={2000} value={body} onChange={e => setBody(e.target.value)} /></label>
      <button className="btn primary block" disabled={!stars || busy} onClick={async () => { if (await run(() => api.addReview(b.id, stars, likes, body.trim()).then(() => true), 'Review posted')) onDone(); }}>Post review</button>
    </div>
  );
}
