import { useState } from 'react';
import { Icon, Logo, Pic, ROUTES, Seal, SceneOnly } from '../lib/art';
import { go, href, useAction, useLoad } from '../lib/app';
import { api } from '../lib/api';
import { SAMPLE } from '../lib/art';
import { ListingCard, Loading } from '../components/ui';

export function Home() {
  const { data } = useLoad(() => api.listLive(), []);
  const vans = (data || []).filter(l => l.kind === 'caravan').slice(0, 3);
  const parks = (data || []).filter(l => l.kind === 'park').slice(0, 3);
  const hero = SAMPLE.photos.welcome;
  return (
    <>
      <div className="welcome">
        <div className="welcome-art">
          <Pic listing={{ id: 'welcome', kind: 'caravan', region: 'Himachal', place: '', caravan_type: 'Motorhome', title: 'A caravan parked in the mountains', is_sample: true,
            photos: [{ id: 'w', listing_id: 'welcome', path: hero.src, url: hero.src, position: 0, credit: `Photo: ${hero.by} on Unsplash` }] }} h={420} credit eager w={1600} sizes="(min-width: 901px) 60vw, 100vw" />
          <span className="hero-seal"><Seal label="THE TRIBE" size={104} bottom="EST. IN BIR" /></span>
        </div>
        <div className="welcome-copy">
          <Logo size={36} />
          <h2>Pull over somewhere <em>wild.</em></h2>
          <p>Rent a caravan, book a caravan park with power and water, or follow a route across India.</p>
          <a className="btn primary block" href={href('explore')}>Find a caravan</a>
          <a className="btn secondary block" href={href('host')}>I own a caravan or land</a>
          <p className="fine by-raw"><img src="./img/raw-expeditions-logo.png" alt="Raw Expeditions" width={74} height={38} /><span>A Raw Expeditions company, based in Bir</span></p>
        </div>
      </div>

      <section className="home-sec">
        <p className="eyebrow">How it works</p>
        <h2 className="h-display">Three steps to the road</h2>
        <ol className="how">
          <li><span>1</span><b>Pick a caravan or a park</b><small>Every price is the full price, with fees and GST already in.</small></li>
          <li><span>2</span><b>Send a request</b><small>The host confirms your dates, usually within a day. You pay nothing until then.</small></li>
          <li><span>3</span><b>Pay and go</b><small>Pay by UPI once accepted. We share the host's number and pickup details.</small></li>
        </ol>
      </section>

      <section className="home-sec">
        <div className="row between"><div><p className="eyebrow">Caravans</p><h2 className="h-display">Homes on wheels</h2></div><a className="link" href={href('explore')}>See all</a></div>
        {!data ? <Loading /> : <div className="list home-list">{vans.map(l => <ListingCard key={l.id} l={l} />)}</div>}
      </section>

      <section className="home-sec">
        <div className="row between"><div><p className="eyebrow">Caravan parks</p><h2 className="h-display">Power, water, a level pitch</h2></div><a className="link" href={href('explore?kind=park')}>See all</a></div>
        {!data ? <Loading /> : <div className="list home-list">{parks.map(l => <ListingCard key={l.id} l={l} />)}</div>}
      </section>

      <section className="home-sec">
        <div className="row between"><div><p className="eyebrow">Tribe Routes</p><h2 className="h-display">Planned by Raw Expeditions</h2></div><a className="link" href={href('routes')}>See all</a></div>
        <div className="list home-list">
          {ROUTES.map(r => (
            <a key={r.id} className="card card-wide" href={href('route/' + r.id)}>
              <div className="card-media short"><SceneOnly kind={r.scene} seed={r.id} h={160} /><span className="badge olive">Tribe Route</span></div>
              <div className="card-body"><h3>{r.name}</h3><p className="meta">{r.days} days · {r.km.toLocaleString('en-IN')} km · {r.season}</p></div>
            </a>
          ))}
        </div>
      </section>

      <section className="home-band">
        <div className="home-band-art"><SceneOnly kind="forest" seed="host-band" h={300} /></div>
        <div className="home-band-copy">
          <p className="eyebrow light">For owners and landowners</p>
          <h2 className="h-display light">Own a caravan, or land with a view?</h2>
          <p>List it free. You decide the price and the dates, and you accept each request yourself. We check every listing before it goes live.</p>
          <div className="row gap"><a className="btn primary" href={href('host/new?kind=caravan')}>List a caravan</a><a className="btn secondary light" href={href('host/new?kind=park')}>Open your land</a></div>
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
