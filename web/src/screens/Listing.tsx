import { useEffect, useState } from 'react';
import { AMENITIES, AMENITY_ICON, Icon } from '../lib/art';
import { back, go, href, useApp, useLoad } from '../lib/app';
import { haptic, sharePage } from '../lib/prefs';
import { api } from '../lib/api';
import { addDays, inr, quote, shortDate, today } from '../lib/pricing';
import { ErrorBox, Gallery, Loading, SaveButton, StatusPill, Stars, TrustBlock } from '../components/ui';
import type { Listing as L } from '../lib/types';

export function Listing({ id }: { id: string }) {
  const { session, toast } = useApp();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = document.getElementById('screen'); if (!el) return;
    const f = () => setScrolled(el.scrollTop > 240);
    el.addEventListener('scroll', f, { passive: true }); return () => el.removeEventListener('scroll', f);
  }, []);
  const { data, error, loading, reload } = useLoad(async () => {
    const [l, reviews, un] = await Promise.all([api.getListing(id), api.reviews(id), api.unavailableDays(id)]);
    return { l, reviews, un: new Set(un) };
  }, [id]);
  if (loading && !data) return <Loading />;
  if (error) return <div className="pad"><ErrorBox msg={error} retry={reload} /></div>;
  const l = data?.l;
  if (!l) return <div className="pad"><ErrorBox msg="This listing isn't available. It may be paused or still in review." /><a className="btn secondary block" href={href('explore')}>Back to explore</a></div>;
  const mine = session?.userId === l.host_id;
  const caravan = l.kind === 'caravan';
  const nextFree = firstFreeRun(data!.un, 2);
  const q = quote({ listing: l, nights: 2 });
  const share = async () => { haptic(); const r = await sharePage(l.title, `${l.title} on The Caravan Tribe`); if (r === 'copied') toast('Link copied'); };

  return (
    <>
      <div className={'detail-bar' + (scrolled ? ' show' : '')}>
        <button className="icon-btn" onClick={() => back('explore')} aria-label="Back"><Icon name="back" size={22} /></button>
        <b>{l.title}</b>
        <button className="icon-btn" onClick={share} aria-label="Share"><Icon name="send" size={20} /></button>
        <SaveButton id={l.id} title={l.title} className="flat" />
      </div>
      <div className="hero-media">
        <Gallery listing={l} h={320} />
        <button className="icon-btn float left" onClick={() => back('explore')} aria-label="Back"><Icon name="back" size={22} /></button>
        <div className="float-actions">
          <button className="icon-btn float-btn" onClick={share} aria-label="Share"><Icon name="send" size={20} /></button>
          <SaveButton id={l.id} title={l.title} />
        </div>
        {l.is_sample && <span className="badge sample hero-sample">Sample listing</span>}
      </div>
      <div className="pad detail">
        {l.is_sample && api.mode === 'supabase' && <div className="note"><Icon name="bulb" size={18} /><p><b>This is an example listing</b> to show how The Caravan Tribe works. Real caravans and parks open soon. <a className="link inline" href={href('join')}>Get notified</a></p></div>}
        {mine && <div className="note"><Icon name="key" size={18} /><p>This is your listing ({<StatusPill s={l.status} />}). <a className="link inline" href={href('host/edit/' + l.id)}>Edit it</a></p></div>}
        <p className="eyebrow">{caravan ? `${l.caravan_type} · ${l.place}` : l.place_kind}</p>
        <h2 className="h-display">{l.title}</h2>
        {!caravan && <p className="meta"><Icon name="pin" size={16} /> {l.place}</p>}
        <p><Stars rating={l.rating} count={l.review_count} />{!caravan && l.spots ? <> · {l.spots} pitches</> : null}</p>
        {caravan && (
          <div className="specs">
            <div><Icon name="bed" size={20} /><b>{l.sleeps}</b><small>Sleeps</small></div>
            <div><Icon name="gear" size={20} /><b>{l.gearbox || '—'}</b><small>Gearbox</small></div>
            <div><Icon name="fuel" size={20} /><b>{l.fuel || '—'}</b><small>Fuel</small></div>
            <div><Icon name="wheel" size={20} /><b>{l.drive || '—'}</b><small>Drive</small></div>
          </div>
        )}
        {l.summary && <p className="lead">{l.summary}</p>}
        <TrustBlock caravan={caravan} />

        <div className="live"><Icon name="calendarCheck" size={20} /><div><b>Availability</b><small>{nextFree ? `Next free: ${shortDate(nextFree)} onwards` : 'Fully booked for the next few months'}. The host confirms every request.</small></div></div>

        {caravan && <>
          <h3 className="h-sec">How you get it</h3>
          <div className="options">
            {(['self_drive', 'delivered'] as const).map(u => (
              <div key={u} className={'opt' + (l.use_modes.includes(u) ? '' : ' off')}>
                <Icon name={u === 'self_drive' ? 'key' : 'truck'} size={22} />
                <div><b>{u === 'self_drive' ? 'Self drive' : 'Delivered to a park'}</b><small>{u === 'self_drive' ? `Pick up from ${l.place.split(',')[0]}. Valid driving licence needed.` : 'Towed or driven to your park and set up for you.'}</small></div>
                {l.use_modes.includes(u) ? <Icon name="check" size={18} extra="ok" /> : <small className="muted">Not offered</small>}
              </div>
            ))}
          </div>
          {l.deposit > 0 && <div className="deposit"><Icon name="rupee" size={18} /><p><b>Refundable deposit {inr(l.deposit)}</b>, held at pickup and returned after the caravan comes back. Not part of the price.</p></div>}
          {l.features.length > 0 && <><h3 className="h-sec">On board</h3><ul className="ticks">{l.features.map(f => <li key={f}><Icon name="check" size={16} />{f}</li>)}</ul></>}
        </>}

        {!caravan && <>
          <h3 className="h-sec">What's here</h3>
          <div className="amen-grid">{AMENITIES.map(a => <div key={a} className={l.amenities.includes(a) ? '' : 'off'}><Icon name={AMENITY_ICON[a]} size={22} /><span>{a === 'Road access for big vehicles' ? 'Big-vehicle access' : a}</span></div>)}</div>
          <div className="rule" />
          <h3 className="h-sec">The park code</h3>
          <p className="muted small">Inspired by Himachal's dev van sacred groves, where no tree is cut and no leaf is taken.</p>
          <ol className="code-list"><li>Take nothing from the forest: no wood, no leaves, no stones.</li><li>Leave your pitch as you found it. Carry out all waste.</li><li>Quiet after 10 pm; no amplified music.</li><li>Fire only in the marked ring, never left alone.</li><li>Greet the land and the people who keep it.</li></ol>
          <h3 className="h-sec">Good to know</h3>
          <ul className="ticks plain"><li><Icon name="clock" size={16} />Check-in from 2 pm, check-out by 11 am</li><li><Icon name="truck" size={16} />{l.amenities.includes('Road access for big vehicles') ? 'Access road suits motorhomes and trailers' : 'Narrow last stretch: campervans recommended'}</li></ul>
        </>}

        <h3 className="h-sec">Your host</h3>
        <div className="host"><span className="avatar">{(l.host_name || 'R')[0]}</span><div><b>{l.host_name || 'Host'}</b><small>{l.is_sample ? 'Sample listing by Raw Expeditions' : 'Phone number shared once your request is accepted'}</small></div></div>

        <h3 className="h-sec">What the tribe says</h3>
        {data!.reviews.length ? data!.reviews.map(r => (
          <blockquote key={r.id} className="review"><p>{r.body ? `"${r.body}"` : r.likes.join(', ')}</p><footer>{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)} · {r.author_name || 'Traveller'}, {shortDate(r.created_at.slice(0, 10))}</footer></blockquote>
        )) : <p className="muted">No reviews yet. Reviews come only from completed trips.</p>}
      </div>
      <div className="cta-bar">
        <div><b>{inr(q.total)}</b> <small>for 2 nights</small><small className="muted block">{inr(Math.round(q.total / 2))} a night, all-in (fees and GST included)</small></div>
        {mine ? <a className="btn secondary" href={href('host/edit/' + l.id)}>Edit listing</a>
          : l.is_sample && api.mode === 'supabase'
            ? <button className="btn primary" disabled title="Sample listings are examples">Sample: not bookable</button>
            : <button className="btn primary" onClick={() => go('request/' + l.id)} disabled={l.status !== 'live'}>{l.is_sample ? 'Try a request' : 'Request to book'}</button>}
      </div>
    </>
  );
}

// First day from which `n` nights in a row are free (within ~6 months).
function firstFreeRun(un: Set<string>, n: number): string | null {
  let d = today();
  for (let i = 0; i < 180; i++, d = addDays(d, 1)) {
    let ok = true;
    for (let k = 0; k < n; k++) if (un.has(addDays(d, k))) { ok = false; break; }
    if (ok) return d;
  }
  return null;
}
export type { L };
