import { useState } from 'react';
import { Icon, Pic, ROUTES, Seal, SceneOnly } from '../lib/art';
import { go, href, useAction, useLoad } from '../lib/app';
import { api } from '../lib/api';
import { SAMPLE } from '../lib/art';
import { ListingCard, Rail, SkeletonCards } from '../components/ui';

export function Home() {
  const { data } = useLoad(() => api.listLive(), []);
  const vans = (data || []).filter(l => l.kind === 'caravan').slice(0, 8);
  const parks = (data || []).filter(l => l.kind === 'park').slice(0, 8);
  const hero = SAMPLE.photos.welcome;
  return (
    <>
      <section className="home-hero">
        <div className="home-hero-art">
          <Pic listing={{ id: 'welcome', kind: 'park', region: 'Himachal', place: '', caravan_type: null, title: 'A caravan parked in the mountains', is_sample: true,
            photos: [{ id: 'w', listing_id: 'welcome', path: hero.src, url: hero.src, position: 0, credit: `Photo: ${hero.by} on Unsplash` }] }} h={520} credit eager w={1600} sizes="100vw" />
        </div>
        <span className="hero-seal"><Seal label="THE TRIBE" size={84} bottom="EST. IN BIR" /></span>
        <div className="home-hero-copy">
          <p className="eyebrow light">Caravans · Parks · Routes across India</p>
          <h1>Pull over somewhere <em>wild.</em></h1>
          <button className="search-pill hero-search" onClick={() => go('explore?focus=1')}>
            <Icon name="search" size={22} />
            <span className="sp-main"><b>Where to?</b><small>Spiti, Thar, Konkan, Coorg…</small></span>
            <span className="round"><Icon name="sliders" size={18} /></span>
          </button>
        </div>
      </section>

      <nav className="cat-tiles" aria-label="Browse">
        <a href={href('explore')} className="cat"><span className="cat-art"><SceneOnly kind="mountain" seed="cat-van" h={96} vehicle="motorhome" /></span><b>Caravans</b><small>Self drive or delivered</small></a>
        <a href={href('explore?kind=park')} className="cat"><span className="cat-art"><SceneOnly kind="forest" seed="cat-park" h={96} /></span><b>Parks</b><small>Power, water, a level pitch</small></a>
        <a href={href('routes')} className="cat"><span className="cat-art"><SceneOnly kind="desert" seed="cat-route" h={96} /></span><b>Routes</b><small>Planned by Raw Expeditions</small></a>
      </nav>

      <section className="home-sec">
        <div className="sec-head"><div><p className="eyebrow">Caravans</p><h2 className="h-display">Homes on wheels</h2></div><a className="see-all" href={href('explore')}>See all <Icon name="chevron" size={16} /></a></div>
        <Rail label="Caravans">{data ? vans.map(l => <ListingCard key={l.id} l={l} variant="rail" />) : <SkeletonCards rail />}</Rail>
      </section>

      <section className="home-sec">
        <div className="sec-head"><div><p className="eyebrow">Caravan parks</p><h2 className="h-display">Somewhere to stop</h2></div><a className="see-all" href={href('explore?kind=park')}>See all <Icon name="chevron" size={16} /></a></div>
        <Rail label="Caravan parks">{data ? parks.map(l => <ListingCard key={l.id} l={l} variant="rail" />) : <SkeletonCards rail />}</Rail>
      </section>

      <section className="home-sec">
        <p className="eyebrow">How it works</p>
        <h2 className="h-display">Request, then pay</h2>
        <ol className="how">
          <li><span>1</span><b>Pick a caravan or a park</b><small>The price you see is the full price, with fees and GST already in.</small></li>
          <li><span>2</span><b>Send a request</b><small>The host confirms your dates, usually within a day. Nothing to pay until then.</small></li>
          <li><span>3</span><b>Pay by UPI and go</b><small>Once accepted, pay from your UPI app and get the host's number and pickup details.</small></li>
        </ol>
      </section>

      <section className="home-sec">
        <div className="sec-head"><div><p className="eyebrow">Tribe Routes</p><h2 className="h-display">Drives we've done</h2></div><a className="see-all" href={href('routes')}>See all <Icon name="chevron" size={16} /></a></div>
        <Rail label="Tribe Routes">
          {ROUTES.map(r => (
            <a key={r.id} className="card lcard rail route-card" href={href('route/' + r.id)}>
              <div className="card-media"><SceneOnly kind={r.scene} seed={r.id} h={200} /><span className="badge olive">Tribe Route</span></div>
              <div className="card-body"><p className="eyebrow">{r.season}</p><h3>{r.name}</h3><p className="meta">{r.days} days · {r.km.toLocaleString('en-IN')} km · {r.level}</p></div>
            </a>
          ))}
        </Rail>
      </section>

      <section className="home-band">
        <div className="home-band-art"><SceneOnly kind="forest" seed="host-band" h={300} /></div>
        <div className="home-band-copy">
          <p className="eyebrow light">For owners and landowners</p>
          <h2 className="h-display light">Own a caravan, or land with a view?</h2>
          <p>List it free. You set the price and the dates, and you accept each request yourself. We check every listing before it goes live.</p>
          <div className="row gap wrap"><a className="btn primary" href={href('host/new?kind=caravan')}>List a caravan</a><a className="btn secondary light" href={href('host/new?kind=park')}>Open your land</a></div>
        </div>
      </section>

      <Waitlist />
    </>
  );
}

function Waitlist() {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('traveller');
  const [done, setDone] = useState(false);
  const { busy, run } = useAction();
  return (
    <section className="home-sec waitlist">
      <Icon name="mail" size={26} />
      <h2 className="h-display">Hear when new routes and parks open</h2>
      {done ? <p className="lead">Thank you. We'll write when there's something worth the drive. <button className="link inline" onClick={() => go('join')}>Tell us what you need</button></p> : (
        <form onSubmit={async e => { e.preventDefault(); if (await run(() => api.joinWaitlist({ email: email.trim(), role }).then(() => true))) setDone(true); }}>
          <div className="wl-row">
            <label className="sr" htmlFor="wl-email">Email</label>
            <input id="wl-email" type="email" required placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
            <select aria-label="I am a" value={role} onChange={e => setRole(e.target.value)}>
              <option value="traveller">Traveller</option><option value="caravan_owner">Caravan owner</option><option value="landowner">Landowner</option>
            </select>
            <button className="btn primary" disabled={busy}>Join</button>
          </div>
          <p className="fine">One email a month at most. No sharing, ever.</p>
        </form>
      )}
    </section>
  );
}
