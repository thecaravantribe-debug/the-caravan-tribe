/* The Caravan Tribe — showcase app. Plain JS, hash routes, no build step. */
(function () {
  const D = TCT.data, I = TCT.icon, S = TCT.scene;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const byId = (list, id) => list.find(x => x.id === id);
  const RAW_LOGO = 'assets/img/raw-expeditions-logo.png';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- state ----------
  const fresh = () => ({
    tab: 'caravans', filter: 'All',
    booking: { kind: 'caravan', id: 'spiti-nomad', start: 12, end: 16, guests: 2, mode: 'Self drive', park: 'bir-meadow', pay: 'UPI' },
    trips: [{ ref: 'TCT-7Q3M', kind: 'park', id: 'rann-salt', start: 'Feb 14', end: 'Feb 17', nights: 3, total: 5778, past: true }],
    saved: { 'coorg-canopy': true },
    requests: JSON.parse(JSON.stringify(D.partner.requests)),
    onb: { role: 'caravan', iam: 'Individual owner', types: ['Campervan'], sleeps: '4', count: 1, use: ['Self drive'], rate: 6500, docs: {}, photos: 0,
      place: 'Private land', loc: '', spots: 4, have: ['Fresh water', 'Toilets'], size: '' },
    plan: 'basic', phone: '98765 43210', signedIn: false, partnerIn: false, toast: '', cancel: 'standard', addons: [], upi: 'PhonePe', quiz: { step: 0, a: [] },
    q: '', f: { region: 'All India', near: false, cal: 'Exact dates', sleeps: 1, price: 20000, amen: [], rating: 0 },
    compare: [], overlay: '', tour: 0, toured: false, view: { id: '', tab: 'out', rot: -30, spot: 0 }, spinning: false,
    route: { from: 'Manali', stops: [['bir-meadow', 2], ['chandratal', 2]], caravan: 'spiti-nomad' },
    myReviews: [], draft: { ref: '' }, points: 1240, feedback: '', asked: [], ticket: '', sosSent: false, supTab: 'chat',
    chat: [{ text: 'Namaste! I\'m the Tribe assistant. Ask me about bookings, hookups, licences or roadside help.', q: ['How do hookups work?', 'Can I cancel?', 'I broke down'] }]
  });
  let st;
  try { st = Object.assign(fresh(), JSON.parse(localStorage.getItem('tct-state') || '{}')); } catch (e) { st = fresh(); }
  const save = () => { try { localStorage.setItem('tct-state', JSON.stringify(Object.assign({}, st, { toast: '' }))); } catch (e) { } };

  // ---------- helpers ----------
  // Hash names stay plain (letters, digits, hyphens) so links work when embedded: t/caravan/x <-> t-caravan--x
  const toHash = path => { const [a, sc, prm] = path.split('/'); return a + '-' + sc + (prm ? '--' + prm : ''); };
  const fromHash = h => { h = h.replace(/^#\/?/, ''); if (!h) return 't/welcome'; if (h.includes('/')) return h; const a = h[0], rest = h.slice(2).split('--'); return a + '/' + rest[0] + (rest[1] ? '/' + rest[1] : ''); };
  const go = h => { location.hash = '#' + toHash(h); };
  const stars = (r, n) => `<span class="rating">${I('star', 14, 'fill')} ${r.toFixed(1)}${n != null ? ` <span class="muted">(${n})</span>` : ''}</span>`;
  const bar = (title, back, right) => `<header class="appbar">${back ? `<button class="icon-btn" data-back aria-label="Back">${I('back', 22)}</button>` : '<span class="appbar-gap"></span>'}<h1>${title || ''}</h1>${right || '<span class="appbar-gap"></span>'}</header>`;
  const chip = (label, on, attrs) => `<button class="chip${on ? ' on' : ''}" ${attrs || ''}>${on ? I('check', 14) : ''}${esc(label)}</button>`;
  const nights = b => (b.end && b.start ? b.end - b.start : 0);

  // [id, label, price, caravan-only, per-night]
  const ADDONS = [['kit', 'Camping kit: chairs, table, stove', 800, false, false], ['bedding', 'Bedding and towels', 600, true, false], ['cover', 'Extra damage cover (₹5,00,000 limit)', 450, true, true]];
  function quote(b, opts) {
    const n = nights(b) || 1;
    const lines = [];
    if (b.kind === 'caravan') {
      const c = byId(D.caravans, b.id);
      lines.push([`${c.name} · ${n} night${n > 1 ? 's' : ''} × ${inr(c.rate)}`, c.rate * n]);
      if (b.route && b.route.length) b.route.forEach(([pid, pn]) => { const p = byId(D.parks, pid); lines.push([`${p.name} · ${pn} night${pn > 1 ? 's' : ''} × ${inr(p.rate)}`, p.rate * pn]); });
      else if (b.mode === 'Delivered to a park') {
        const p = byId(D.parks, b.park);
        lines.push([`${p.name} pitch · ${n} × ${inr(p.rate)}`, p.rate * n]);
        lines.push(['Delivery, setup and hookup', D.fees.delivery]);
      }
    } else {
      const p = byId(D.parks, b.id);
      lines.push([`${p.name} pitch · ${n} night${n > 1 ? 's' : ''} × ${inr(p.rate)}`, p.rate * n]);
    }
    const stay = lines.reduce((a, l) => a + l[1], 0);
    if (opts && opts.checkout) {
      if (st.cancel === 'flex') lines.push(['Flexible cancellation (+8%)', stay * 0.08]);
      if (st.cancel === 'nonref') lines.push(['Non-refundable saving (−10%)', -stay * 0.10]);
      ADDONS.filter(x => st.addons.includes(x[0]) && (b.kind === 'caravan' || !x[3])).forEach(x => lines.push([x[1] + (x[4] ? ` · ${n} night${n > 1 ? 's' : ''}` : ''), x[2] * (x[4] ? n : 1)]));
    }
    const sub = lines.reduce((a, l) => a + l[1], 0);
    const fee = stay * D.fees.service, gst = fee * D.fees.gst;
    lines.push(['Tribe service fee (7%)', fee]);
    lines.push(['GST on service fee (18%)', gst]);
    return { lines, total: sub + fee + gst, n };
  }

  // Picture: the illustrated scene always renders; a credited sample photo sits on top once it loads.
  function P(kind, id, o) {
    o = o || {};
    const svg = S(kind, id, o), ph = (D.photos || {})[id];
    if (!ph || o.noPhoto) return svg;
    const u = w => `${ph.src}?auto=format&fit=crop&w=${w}&q=72`;
    const w = o.w || (o.h && o.h <= 130 ? 240 : 900);
    const credit = o.credit ? `<span class="ph-credit">Sample photo · ${o.link ? `<a href="${ph.page}?utm_source=the_caravan_tribe&utm_medium=referral" target="_blank" rel="noopener noreferrer">${esc(ph.by)}</a> on <a href="https://unsplash.com/?utm_source=the_caravan_tribe&utm_medium=referral" target="_blank" rel="noopener noreferrer">Unsplash</a>` : esc(ph.by) + ' / Unsplash'}</span>` : '';
    return `<span class="pic">${svg}<img class="ph" src="${u(w)}" srcset="${u(Math.round(w / 2))} ${Math.round(w / 2)}w, ${u(w)} ${w}w, ${u(w * 2)} ${w * 2}w" sizes="${o.sizes || (w > 400 ? '(min-width: 901px) 50vw, 100vw' : '120px')}" alt="${esc(ph.alt)}" loading="${o.eager ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer">${credit}</span>`;
  }

  // All-in price for a card: rental + Tribe fee + GST for the selected dates (no surprises later).
  function allIn(kind, it) {
    const b = st.booking, n = Math.max(1, (b.end || b.start + 4) - b.start);
    const q = quote({ kind, id: it.id, start: b.start, end: b.start + n, mode: 'Self drive' });
    return `<div class="allin"><b>${inr(q.total)} <small>total</small></b><small>${n} night${n > 1 ? 's' : ''}, ${b.start}–${b.start + n} Dec · incl. fees and GST</small></div>`;
  }

  // ---------- cards ----------
  const caravanCard = (c, km) => `
    <article class="card" data-go="t/caravan/${c.id}" tabindex="0" role="link" aria-label="${esc(c.name)}">
      <div class="card-media">${P(c.scene, c.id, { vehicle: c.body, h: 220, label: c.name, credit: true })}
        <span class="badge">${c.type}</span>
        <button class="save${st.saved[c.id] ? ' on' : ''}" data-save="${c.id}" aria-label="Save">${I('heart', 18)}</button></div>
      <div class="card-body">
        <div class="row between"><p class="eyebrow">${c.base.split(',')[0]}</p>${stars(c.rating, c.reviews)}</div>
        <h3>${c.name}</h3>
        <p class="meta">${I('bed', 15)} Sleeps ${c.sleeps} · ${c.use.join(' or ')}${km != null ? ` · ${km < 5 ? 'right here' : km + ' km away'}` : ''}</p>
        <p class="avail"><i></i>${(c.booked || []).includes(st.booking.start) ? `Booked ${st.booking.start} Dec · next free ${nextFree(c)} Dec` : `Free from ${st.booking.start} Dec`}</p>
        <div class="row between card-foot">${allIn('caravan', c)}
          <button class="cmp-btn${st.compare.includes(c.id) ? ' on' : ''}" data-cmp="${c.id}" aria-pressed="${st.compare.includes(c.id)}">${st.compare.includes(c.id) ? I('check', 14) : I('plus', 14)} Compare</button></div>
      </div>
    </article>`;
  const parkCard = (p, km) => `
    <article class="card" data-go="t/park/${p.id}" tabindex="0" role="link" aria-label="${esc(p.name)}">
      <div class="card-media">${P(p.scene, p.id, { h: 220, label: p.name, credit: true })}<span class="badge">${p.kind}</span>
        <span class="spots">${p.free} of ${p.spots} pitches free</span></div>
      <div class="card-body">
        <div class="row between"><p class="eyebrow">${p.place.split(',').slice(-1)[0].trim()}</p>${stars(p.rating, p.reviews)}</div>
        <h3>${p.name}</h3>
        <p class="amen-row">${p.amenities.slice(0, 6).map(a => `<span title="${a}">${I(D.amenityIcon[a], 16)}</span>`).join('')}${p.amenities.length > 6 ? `<span class="muted">+${p.amenities.length - 6}</span>` : ''}</p>
        ${allIn('park', p)}${km != null ? `<small class="km">${km < 5 ? 'Right here' : km + ' km away'}</small>` : ''}
      </div>
    </article>`;
  const routeCard = r => `
    <article class="card card-wide" data-go="t/route/${r.id}" tabindex="0" role="link" aria-label="${esc(r.name)}">
      <div class="card-media short">${P(r.scene, r.id, { h: 160, label: r.name, credit: true })}<span class="badge olive">Tribe Route</span><span class="card-seal">${TCT.seal('ROUTE', 54, { bottom: 'PLANNED BY US' })}</span></div>
      <div class="card-body">
        <h3>${r.name}</h3>
        <p class="meta">${r.days} days · ${r.km.toLocaleString('en-IN')} km · ${r.level} · ${r.season}</p>
        <p class="stops">${r.stops.slice(0, 5).join(' → ')}${r.stops.length > 5 ? ' …' : ''}</p>
      </div>
    </article>`;

  // ---------- traveller screens ----------
  const T = {};

  T.welcome = () => ({ html: `
    <div class="welcome">
      <div class="welcome-art">${P('mountain', 'welcome', { vehicle: 'motorhome', tribe: true, h: 420, label: 'A caravan parked in the mountains', credit: true, link: true, eager: true, w: 1600, sizes: '(min-width: 901px) 60vw, 100vw' })}<span class="hero-seal">${TCT.seal('THE TRIBE', 104, { bottom: 'EST. IN BIR' })}</span></div>
      <div class="welcome-copy">
        ${TCT.logo(36)}
        <h2>Pull over somewhere <em>wild.</em></h2>
        <p>Rent a caravan, book a padav (a halt for the night) with power and water, or follow a route across India.</p>
        <button class="btn primary block" data-go="t/login">I'm travelling</button>
        <button class="btn secondary block" data-go="p/role">I own a caravan or land</button>
        <p class="fine by-raw"><img src="${RAW_LOGO}" alt="Raw Expeditions" width="74" height="38"><span>A Raw Expeditions company · <button class="link inline" data-action="intro">Watch the intro</button></span></p>
      </div>
    </div>` });

  T.login = () => ({ html: `${bar('', true)}
    <div class="pad">
      <p class="eyebrow">Sign in</p>
      <h2 class="h-display">Your phone number</h2>
      <p class="muted">We'll send a one-time code on SMS or WhatsApp.</p>
      <label class="field"><span>Mobile number</span><div class="phone-in"><b>+91</b><input inputmode="numeric" value="${esc(st.phone)}" data-bind="phone" aria-label="Mobile number"></div></label>
      <label class="field"><span>Enter the 4-digit code</span>
        <div class="otp">${['4', '7', '1', '9'].map(d => `<input value="${d}" maxlength="1" inputmode="numeric" aria-label="Code digit">`).join('')}</div></label>
      <p class="fine">Demo: the code is filled in for you.</p>
      <button class="btn primary block" data-action="signin">Continue</button>
      <div class="divider"><span>or</span></div>
      <button class="btn secondary block" data-action="signin">${I('chat', 18)} Continue with WhatsApp</button>
      <p class="fine center">By continuing you agree to the Tribe terms and privacy policy.</p>
    </div>` });

  T.explore = () => {
    const tab = st.tab, q = st.q.trim().toLowerCase();
    const match = (...xs) => !q || xs.some(x => x.toLowerCase().includes(q));
    let list = '';
    if (tab === 'caravans') list = filtered('caravan').filter(({ it }) => match(it.name, it.base, it.region, it.type)).map(({ it, km }) => caravanCard(it, st.f.near ? km : null)).join('');
    if (tab === 'parks') list = filtered('park').filter(({ it }) => match(it.name, it.place, it.region, it.kind)).map(({ it, km }) => parkCard(it, st.f.near ? km : null)).join('');
    if (tab === 'routes') list = `<button class="builder-card" data-go="t/builder">${I('route', 26)}<div><b>Build your own route</b><small>Pick parks, set nights, choose a caravan</small></div>${I('chevron', 18)}</button>` + D.routes.filter(r => match(r.name, r.from, r.stops.join(' '))).map(routeCard).join('');
    const fc = filterCount();
    return { nav: 'explore', html: `
      <div class="explore-head">
        <div class="search-pill search">
          ${I('search', 22)}
          <label class="sp-main"><span class="sr">Where to?</span><input type="search" value="${esc(st.q)}" placeholder="Where to?" data-q>
            <small>${st.booking.start}–${st.booking.end || st.booking.start + 4} Dec · ${st.booking.guests} guest${st.booking.guests > 1 ? 's' : ''}${st.f.near ? ' · near me' : ''}</small></label>
          ${tab === 'routes' ? '' : `<button class="round filter-btn${fc ? ' on' : ''}" data-overlay="filters" aria-label="Filters${fc ? ', ' + fc + ' on' : ''}">${I('sliders', 20)}${fc ? `<span class="dot-count">${fc}</span>` : ''}</button>`}
          <button class="round" data-go="t/map" aria-label="Map">${I('map', 20)}</button>
        </div>
        <div class="seg" role="tablist">
          ${[['caravans', 'Vans', 'caravan'], ['parks', 'Parks', 'land'], ['routes', 'Routes', 'route']].map(([k, l, ic]) => `<button role="tab" aria-selected="${tab === k}" data-tab="${k}">${I(ic, 24)}${l}</button>`).join('')}
        </div>
      </div>
      ${fc && tab !== 'routes' ? `<div class="chips scroll-x">${[st.f.near && 'Near me', st.f.region !== 'All India' && st.f.region, tab === 'caravans' && st.f.cal !== 'Exact dates' && st.f.cal, tab === 'caravans' && st.f.sleeps > 1 && st.f.sleeps + '+ guests', st.f.price < 20000 && 'Up to ' + inr(st.f.price), st.f.rating && st.f.rating + '+ rating', ...st.f.amen].filter(Boolean).map(x => `<button class="chip on" data-overlay="filters">${esc(String(x))}</button>`).join('')}<button class="chip" data-f-clear>Clear</button></div>` : ''}
      ${tab === 'caravans' && !fc && !q ? `<div class="pad-x"><button class="quiz-card" data-go="t/quiz">${I('compass', 26)}<div><b>First time in a caravan?</b><small>Three questions and we'll suggest one.</small></div>${I('chevron', 18)}</button></div><div style="height:14px"></div>` : ''}
      ${tab === 'parks' ? `<div class="note">${TCT.padav(18)}<p>India has very few proper caravan parks. Every padav here is visited and checked for level ground, safe access and the hookups it lists.</p></div>` : ''}
      ${tab === 'routes' ? `<div class="note">${I('route', 18)}<p>Self-drive routes planned by <b>Raw Expeditions</b>. Caravan and parks booked together.</p></div>` : ''}
      <div class="list">${list || `<div class="empty-card"><svg class="contour-bg" aria-hidden="true"><rect width="100%" height="100%" fill="url(#tct-contour)"/></svg>${I('search', 28)}<p>Nothing matches. Try fewer filters.</p><button class="btn secondary" data-f-clear>Clear filters</button></div>`}</div>` };
  };

  T.map = () => {
    // Navigator's-chart style map: project lat/lng into a box covering India.
    const x = lng => ((lng - 67) / (90 - 67)) * 100, y = lat => ((36 - lat) / (36 - 8)) * 100;
    // Place each price label above, right, below or left of its dot, avoiding earlier labels.
    const boxes = [], LW = 16, LH = 6.5;
    const spots = { up: (px, py) => [px - LW / 2, py - LH - 2.5], right: (px, py) => [px + 2.5, py - LH / 2], down: (px, py) => [px - LW / 2, py + 2.5], left: (px, py) => [px - LW - 2.5, py - LH / 2] };
    const hit = (a, b) => a[0] < b[0] + LW && b[0] < a[0] + LW && a[1] < b[1] + LH && b[1] < a[1] + LH;
    const pins = D.parks.map(p => {
      const px = x(p.lng), py = y(p.lat);
      let side = 'up';
      for (const k of ['up', 'right', 'down', 'left']) { const bx = spots[k](px, py); if (!boxes.some(b => hit(b, bx))) { side = k; break; } }
      boxes.push(spots[side](px, py));
      return `<button class="pin ${side}" style="left:${px.toFixed(1)}%;top:${py.toFixed(1)}%" data-go="t/park/${p.id}" aria-label="${esc(p.name)}, ${inr(p.rate)} a night"><span class="glyph">${TCT.padav(18)}</span><span>${inr(p.rate)}</span></button>`;
    }).join('');
    const india = [[68.4,23.6],[69.6,22.4],[70.9,20.7],[72.6,21.4],[72.8,19],[73.4,16.5],[74.1,14.8],[74.8,12.9],[75.8,11.2],[76.3,9.5],[77.5,8.1],[78.2,8.9],[79.3,10.3],[79.9,12.2],[80.3,13.1],[80.1,15.5],[82.3,16.6],[83.3,17.7],[85.1,19.3],[86.9,20.8],[87.9,22],[89,21.8],[88.6,24.3],[88.1,25.4],[89.8,25.9],[92,25],[93.5,24],[94.6,25.5],[95.2,26.9],[97.3,28.2],[95.5,29.2],[92,27.8],[88.9,27.3],[88.1,26.6],[86,26.6],[84,27.4],[81,28.7],[80.1,30.2],[79,31],[78.4,32.5],[79.3,33.2],[78,35.3],[76,35.8],[74.5,34.8],[73.9,33.2],[74.6,32.4],[75.3,32.2],[74.6,31],[73.9,29.9],[72.3,28.2],[70.8,27.8],[70.1,26.6],[70.5,25.2],[71.1,24.4],[68.8,24.2]];
    const outline = 'M' + india.map(([g, t]) => x(g).toFixed(1) + ' ' + y(t).toFixed(1)).join(' L') + 'Z';
    return { nav: 'map', html: `${bar('Padavs across India')}
      <div class="chart">
        <svg class="chart-grid" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 10} 0V100M0 ${i * 10}H100" />`).join('')}
          <path class="land" d="${outline}"/>
        </svg>
        <div class="compass">${TCT.compassRing(52)}</div>
        ${[['Himalaya', 50, 26], ['Thar', 8, 36], ['Deccan', 40, 58], ['Bay of', 68, 66], ['Bengal', 70, 71], ['Arabian', 4, 66], ['Sea', 8, 71]].map(([t, l, tp]) => `<span class="chart-label" style="left:${l}%;top:${tp}%">${t}</span>`).join('')}
        ${pins}
      </div>
      <div class="sheet">
        <p class="eyebrow">${D.parks.length} parks · ${D.parks.reduce((a, p) => a + p.free, 0)} pitches free this week</p>
        <div class="mini-list">${D.parks.map(p => `<button class="mini" data-go="t/park/${p.id}"><div class="mini-art">${P(p.scene, p.id, { h: 120 })}</div><div><b>${p.name}</b><small>${p.place.split(',').slice(-1)[0]} · ${inr(p.rate)}</small></div></button>`).join('')}</div>
      </div>` };
  };

  T.caravan = id => {
    const c = byId(D.caravans, id) || D.caravans[0];
    return { html: `
      <div class="hero-media">${P(c.scene, c.id, { vehicle: c.body, h: 300, label: c.name, credit: true, link: true, eager: true, w: 1400 })}
        <button class="icon-btn float left" data-back aria-label="Back">${I('back', 22)}</button>
        <button class="icon-btn float right save${st.saved[c.id] ? ' on' : ''}" data-save="${c.id}" aria-label="Save">${I('heart', 20)}</button>
        <button class="view360" data-go="t/view/${c.id}">${I('cube', 18)} 360° view</button>
        </div>
      <div class="pad detail">
        <p class="eyebrow">${c.type} · ${c.base}</p>
        <h2 class="h-display">${c.name}</h2>
        <p>${stars(c.rating, c.reviews)}</p>
        <div class="specs">
          <div>${I('bed', 20)}<b>${c.sleeps}</b><small>Sleeps</small></div>
          <div>${I('gear', 20)}<b>${c.gearbox}</b><small>Gearbox</small></div>
          <div>${I('fuel', 20)}<b>${c.fuel}</b><small>Fuel</small></div>
          <div>${I('wheel', 20)}<b>${c.drive}</b><small>Drive</small></div>
        </div>
        <p class="lead">${c.blurb}</p>
        <div class="trust" aria-label="Why you can trust this booking">
          <div class="trust-seal">${TCT.seal('INSPECTED', 56)}<b>Inspected by Raw Expeditions</b><small>Nov 2026 · RC, insurance and a road test</small></div>
          <div>${I('doc', 20)}<b>Damage cover</b><small>Up to ₹2,00,000 included</small></div>
          <div>${I('truck', 20)}<b>Roadside help</b><small>24 × 7 across your route</small></div>
          <div>${I('chat', 20)}<b>Real people</b><small>WhatsApp support, 7 am – 11 pm</small></div>
          <div>${I('lock', 20)}<b>Pay on the platform</b><small>Money held safely until pickup</small></div>
        </div>
        <div class="contact-row"><button class="btn secondary" data-toast="Opens WhatsApp with ${esc(c.host.name.split(' ')[0])} (demo)">${I('chat', 18)} WhatsApp host</button><button class="btn secondary" data-toast="Video walkaround requested. ${esc(c.host.name.split(' ')[0])} usually replies in 20 min (demo)">${I('camera', 18)} Live walkaround</button></div>
        <p class="resp">${I('clock', 14)} Usually replies within 20 minutes</p>
        <div class="live">${I('calendarCheck', 20)}<div><b>Live availability</b><small>Booked ${(c.booked || []).length ? c.booked.map(d => d + ' Dec').join(', ') : 'nowhere yet'} · everything else in December is free</small></div><span class="live-dot">Live</span></div>
        <button class="opt" data-go="t/view/${c.id}">${I('cube', 22)}<div><b>360° view & touring guide</b><small>Turn it round, see the layout, learn the hookups</small></div>${I('chevron', 18)}</button>
        <h3 class="h-sec">How you get it</h3>
        <div class="options">
          ${['Self drive', 'Delivered to a park'].map(u => `<div class="opt${c.use.includes(u) ? '' : ' off'}">${I(u === 'Self drive' ? 'key' : 'truck', 22)}<div><b>${u}</b><small>${u === 'Self drive' ? 'Pick up from ' + c.base.split(',')[0] + '. Valid licence needed.' : 'We tow or drive it to your park and set it up.'}</small></div>${c.use.includes(u) ? I('check', 18, 'ok') : '<small class="muted">Not offered</small>'}</div>`).join('')}
        </div>
        <div class="deposit">${I('rupee', 18)}<p><b>Refundable deposit ₹10,000</b>, held at pickup and released within 48 hours of return. Not part of the price.</p></div>
        <h3 class="h-sec">On board</h3>
        <ul class="ticks">${c.features.map(f => `<li>${I('check', 16)}${f}</li>`).join('')}</ul>
        <h3 class="h-sec">Your host</h3>
        <div class="host"><span class="avatar">${c.host.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</span><div><b>${c.host.name}</b><small>${c.host.kind}${c.host.fleet > 1 ? ' · ' + c.host.fleet + ' caravans' : ''} · ID verified</small></div><button class="icon-btn" aria-label="Message host">${I('chat', 20)}</button></div>
        <h3 class="h-sec">What the tribe says</h3>
        ${st.myReviews.filter(r => r.id === c.id).map(r => `<blockquote class="review mine"><p>"${esc(r.text || r.likes.join(', '))}"</p><footer>${'★'.repeat(r.stars)} · You, ${r.date}</footer></blockquote>`).join('')}
        ${D.reviews.map(r => `<blockquote class="review"><p>"${r.text}"</p><footer>${'★'.repeat(r.stars)} · ${r.by}, ${r.from}</footer></blockquote>`).join('')}
      </div>
      <div class="cta-bar"><div><b>${inr(quote({ kind: 'caravan', id: c.id, start: st.booking.start, end: st.booking.end || st.booking.start + 4, mode: 'Self drive' }).total)}</b> <small>total</small><small class="muted block">${st.booking.start}–${st.booking.end || st.booking.start + 4} Dec · fees and GST included</small></div>
        <button class="btn primary" data-action="book-caravan" data-id="${c.id}">Reserve</button></div>` };
  };

  T.park = id => {
    const p = byId(D.parks, id) || D.parks[0];
    const all = Object.keys(D.amenityIcon);
    return { html: `
      <div class="hero-media">${P(p.scene, p.id, { h: 300, label: p.name, credit: true, link: true, eager: true, w: 1400 })}
        <button class="icon-btn float left" data-back aria-label="Back">${I('back', 22)}</button></div>
      <div class="pad detail">
        <p class="eyebrow">${p.kind}</p>
        <h2 class="h-display">${p.name}</h2>
        <p class="meta">${I('pin', 16)} ${p.place}</p>
        <p>${stars(p.rating, p.reviews)} · <b>${p.free}</b> of ${p.spots} pitches free</p>
        <p class="lead">${p.blurb}</p>
        <div class="visited">${TCT.seal('VISITED', 60)}<p><b>Visited by Raw Expeditions</b>Level ground, access road and every hookup listed here were checked on site.</p></div>
        <h3 class="h-sec">Pitch types</h3>
        <div class="pitch-types">
          <div><span class="glyph">${TCT.padav(22)}</span><span><b>Caravan pitch with hookup</b><small>Level, about 8 × 4 m, 16 A power</small></span><b>${inr(p.rate)}</b></div>
          <div><span class="glyph">${TCT.padav(22)}</span><span><b>Caravan pitch, no hookup</b><small>Self-contained vans</small></span><b>${inr(Math.max(500, p.rate - 300))}</b></div>
        </div>
        <div class="contact-row"><button class="btn secondary" data-toast="Opens WhatsApp with ${esc(p.host)} (demo)">${I('chat', 18)} WhatsApp the park</button><button class="btn secondary" data-toast="Video walkaround requested (demo)">${I('camera', 18)} Live walkaround</button></div>
        <h3 class="h-sec">What's here</h3>
        <div class="amen-grid">${all.map(a => `<div class="${p.amenities.includes(a) ? '' : 'off'}">${I(D.amenityIcon[a], 22)}<span>${a === 'Road access for big vehicles' ? 'Big-vehicle access' : a}</span></div>`).join('')}</div>
        <div class="rule"></div>
        <h3 class="h-sec">The padav code</h3>
        <p class="muted small">Inspired by Himachal's dev van sacred groves, where no tree is cut and no leaf is taken.</p>
        <ol class="code-list"><li>Take nothing from the forest: no wood, no leaves, no stones.</li><li>Leave your pitch as you found it. Carry out all waste.</li><li>Quiet after 10 pm; no amplified music.</li><li>Fire only in the marked ring, never left alone.</li><li>Greet the land and the people who keep it.</li></ol>
        <div class="rule"></div>
        <h3 class="h-sec">Good to know</h3>
        <ul class="ticks plain"><li>${I('clock', 16)}Check-in from 2 pm, check-out by 11 am</li><li>${I('truck', 16)}${p.amenities.includes('Road access for big vehicles') ? 'Access road suits motorhomes and trailers' : 'Narrow last stretch: campervans recommended'}</li><li>${I('shield', 16)}Hosted by ${p.host}</li></ul>
        ${st.myReviews.filter(r => r.id === p.id).map(r => `<h3 class="h-sec">Your review</h3><blockquote class="review mine"><p>"${esc(r.text || r.likes.join(', '))}"</p><footer>${'★'.repeat(r.stars)} · ${r.date}</footer></blockquote>`).join('')}
        <h3 class="h-sec">No caravan yet?</h3>
        <p class="muted">Rent one and we'll deliver it here, set up and hooked in.</p>
        <div class="scroll-x cards-x">${D.caravans.filter(c => c.use.includes('Delivered to a park')).map(c => `<button class="mini" data-action="book-caravan" data-id="${c.id}" data-park="${p.id}"><div class="mini-art">${P(c.scene, c.id, { vehicle: c.body, h: 120 })}</div><div><b>${c.name}</b><small>${inr(c.rate)} / night</small></div></button>`).join('')}</div>
      </div>
      <div class="cta-bar"><div><b>${inr(quote({ kind: 'park', id: p.id, start: st.booking.start, end: st.booking.end || st.booking.start + 4 }).total)}</b> <small>total</small><small class="muted block">${st.booking.start}–${st.booking.end || st.booking.start + 4} Dec · fees and GST included</small></div>
        <button class="btn primary" data-action="book-park" data-id="${p.id}">Reserve</button></div>` };
  };

  T.route = id => {
    const r = byId(D.routes, id) || D.routes[0];
    const c = byId(D.caravans, r.caravan);
    return { html: `
      <div class="hero-media">${P(r.scene, r.id, { vehicle: c.body, h: 280, label: r.name, credit: true, link: true, eager: true, w: 1400 })}<span class="hero-seal">${TCT.seal('ROUTE', 96, { bottom: 'PLANNED BY US' })}</span>
        <button class="icon-btn float left" data-back aria-label="Back">${I('back', 22)}</button></div>
      <div class="pad detail">
        <p class="eyebrow">Tribe Route · planned and checked by Raw Expeditions</p>
        <h2 class="h-display">${r.name}</h2>
        <div class="specs">
          <div>${I('trips', 20)}<b>${r.days}</b><small>Days</small></div>
          <div>${I('route', 20)}<b>${r.km.toLocaleString('en-IN')}</b><small>km</small></div>
          <div>${I('compass', 20)}<b>${r.level}</b><small>Level</small></div>
          <div>${I('clock', 20)}<b>${r.season}</b><small>Season</small></div>
        </div>
        <p class="lead">${r.blurb}</p>
        <h3 class="h-sec">The way</h3>
        <ol class="timeline">${r.stops.map((s, i) => `<li><span>${i + 1}</span><b>${s}</b>${r.parks.map(pid => byId(D.parks, pid)).filter(p => p.place.includes(s) || p.name.includes(s)).map(p => `<button class="link" data-go="t/park/${p.id}">Overnight at ${p.name}</button>`).join('')}</li>`).join('')}</ol>
        <h3 class="h-sec">Suggested caravan</h3>
        ${caravanCard(c)}
      </div>
      <div class="cta-bar"><div><b>From ${inr(c.rate)}</b> <small>/ night</small><small class="muted block">Caravan + parks, one booking</small></div>
        <button class="btn primary" data-action="book-caravan" data-id="${c.id}">Plan this route</button></div>` };
  };

  T.book = () => {
    const b = st.booking;
    const item = b.kind === 'caravan' ? byId(D.caravans, b.id) : byId(D.parks, b.id);
    const booked = b.kind === 'caravan' ? (item.booked || []) : [];
    let cal = '<div class="cal-head">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span>${d}</span>`).join('') + '</div><div class="cal">';
    cal += '<span></span>'; // 1 Dec 2026 is a Tuesday
    for (let d = 1; d <= 31; d++) {
      const off = booked.includes(d);
      const inR = b.start && b.end && d > b.start && d < b.end;
      const edge = d === b.start || d === b.end;
      cal += `<button class="day${off ? ' off' : ''}${inR ? ' in' : ''}${edge ? ' edge' : ''}" ${off ? 'disabled' : `data-day="${d}"`}>${d}</button>`;
    }
    cal += '</div>';
    const q = quote(b);
    return { html: `${bar('Dates & guests', true)}
      <div class="pad">
        ${bsteps(1)}
        <div class="summary-chip">${P(item.scene, item.id, { vehicle: item.body, h: 120 })}<div><small class="eyebrow">${b.kind === 'caravan' ? item.type : 'Park pitch'}</small><b>${item.name}</b></div></div>
        <h3 class="h-sec">December 2026</h3>
        ${cal}
        <div class="legend"><span><i class="lg-b"></i>Booked</span><span><i class="lg-s"></i>Your dates</span><span class="live-dot">Live</span></div>
        ${b.route && b.route.length ? `<div class="note">${I('route', 18)}<p>Your route: ${b.route.map(([pid, n]) => byId(D.parks, pid).name + ' (' + n + 'n)').join(' → ')}. Parks are added at checkout.</p></div>` : ''}
        <p class="muted small">${b.start ? `Check-in ${b.start} Dec` : 'Pick a check-in day'}${b.end ? ` → check-out ${b.end} Dec · <b>${nights(b)} nights</b>` : b.start ? ' → now pick check-out' : ''}</p>
        <div class="stepper"><div><b>Guests</b><small>${b.kind === 'caravan' ? 'Sleeps ' + item.sleeps : 'Per pitch, up to 6'}</small></div>
          <button class="icon-btn" data-guests="-1" aria-label="Fewer guests">${I('minus', 18)}</button><b class="count">${b.guests}</b><button class="icon-btn" data-guests="1" aria-label="More guests">${I('plus', 18)}</button></div>
        ${b.kind === 'caravan' ? `
          <h3 class="h-sec">How you'll get it</h3>
          <div class="options">${['Self drive', 'Delivered to a park'].map(m => item.use.includes(m) ? `<button class="opt sel${b.mode === m ? ' on' : ''}" data-mode="${m}">${I(m === 'Self drive' ? 'key' : 'truck', 22)}<div><b>${m}</b><small>${m === 'Self drive' ? 'Pick up in ' + item.base.split(',')[0] : 'Pick a park, we set it up'}</small></div><span class="radio"></span></button>` : '').join('')}</div>
          ${b.mode === 'Delivered to a park' ? `<label class="field"><span>Deliver to</span><select data-bind-park>${D.parks.map(p => `<option value="${p.id}"${p.id === b.park ? ' selected' : ''}>${p.name} — ${inr(p.rate)}/night</option>`).join('')}</select></label>` : ''}` : ''}
      </div>
      <div class="cta-bar"><div><b>${inr(q.total)}</b> <small>total</small><small class="muted block">${q.n} night${q.n > 1 ? 's' : ''}, all fees included</small></div>
        <button class="btn primary" ${b.start && b.end ? 'data-go="t/checkout"' : 'disabled'}>Review</button></div>` };
  };

  T.checkout = () => {
    const b = st.booking, q = quote(b, { checkout: true });
    const name = b.kind === 'caravan' ? byId(D.caravans, b.id).name : byId(D.parks, b.id).name;
    const free7 = Math.max(1, b.start - 7), free2 = Math.max(1, b.start - 2);
    const tiers = [
      ['flex', 'Flexible', `Full refund until ${free2} Dec. 50% after.`, '+8%'],
      ['standard', 'Standard', `Full refund until ${free7} Dec. 50% until ${free2} Dec.`, 'Included'],
      ['nonref', 'Non-refundable', 'No refund after booking. Date change once, free.', '−10%']
    ];
    const bars = st.cancel === 'flex' ? [70, 20, 10] : st.cancel === 'standard' ? [45, 25, 30] : [0, 0, 100];
    const addons = ADDONS.filter(x => b.kind === 'caravan' || !x[3]);
    const due = b.pay === 'Pay at pickup' ? q.total * 0.2 : q.total;
    return { html: `${bar('Review & pay', true)}
      <div class="pad">
        ${bsteps(2)}
        <div class="ticket">
          <p class="eyebrow">Your trip</p>
          <h3>${name}</h3>
          <p class="meta">${b.start} Dec → ${b.end} Dec 2026 · ${b.guests} guest${b.guests > 1 ? 's' : ''}${b.kind === 'caravan' ? ' · ' + (b.mode === 'Self drive' ? 'Self drive' : 'Delivered to ' + byId(D.parks, b.park).name) : ''}</p>
        </div>

        <h3 class="h-sec">Cancellation</h3>
        <div class="tiers">${tiers.map(([k, l, d, x]) => `<button class="tier${st.cancel === k ? ' on' : ''}" data-cancel="${k}"><span class="radio"></span><div><b>${l}</b><small>${d}</small></div><span class="delta">${x}</span></button>`).join('')}</div>
        <div class="timeline-bar" aria-hidden="true"><span class="g" style="width:${bars[0]}%"></span><span class="m" style="width:${bars[1]}%"></span><span class="r" style="width:${bars[2]}%"></span></div>
        <div class="timeline-labels"><span>Today</span><span>Full refund · Partial · None</span><span>${b.start} Dec</span></div>

        <h3 class="h-sec">Add anything?</h3>
        <p class="muted small">All optional. Nothing is added unless you tick it.</p>
        <div class="addons">${addons.map(([k, l, pr, , pn]) => `<button class="addon${st.addons.includes(k) ? ' on' : ''}" data-addon="${k}" aria-pressed="${st.addons.includes(k)}"><span class="check-box">${st.addons.includes(k) ? I('check', 14) : ''}</span><div><b>${l}</b><small>${pn ? 'per night' : 'per trip'}</small></div><span class="amt">${inr(pr)}</span></button>`).join('')}</div>

        <h3 class="h-sec">Price details</h3>
        <dl class="bill">${q.lines.map(l => `<div><dt>${l[0]}</dt><dd>${l[1] < 0 ? '−' + inr(-l[1]) : inr(l[1])}</dd></div>`).join('')}<div class="total"><dt>Total (INR)</dt><dd>${inr(q.total)}</dd></div></dl>
        ${b.kind === 'caravan' ? `<div class="deposit">${I('rupee', 18)}<p><b>Plus a refundable ₹10,000 deposit</b> held at pickup, not charged now.</p></div>` : ''}
        ${b.kind === 'caravan' && b.mode === 'Self drive' ? `<div class="note">${I('shield', 18)}<p>We check your driving licence and ID once, via DigiLocker, before pickup. That is the only reason we ask.</p></div>` : ''}

        <h3 class="h-sec">Pay with UPI</h3>
        <div class="upi">${[['PhonePe', '#5F259F', 'Pe'], ['Google Pay', '#1A73E8', 'G'], ['Paytm', '#00B9F1', 'P'], ['Other UPI app', '#2F5D46', '₹']].map(([k, c, t]) => `<button class="${b.pay === 'UPI' && st.upi === k ? 'on' : ''}" data-upi="${k}"><span class="dot" style="background:${c}">${t}</span>${k}</button>`).join('')}</div>
        <div class="other-pay">${[['Card', 'Card'], ['EMI', 'EMI on cards'], ['Pay at pickup', '20% now, rest at pickup']].map(([k, l]) => chip(l, b.pay === k, `data-pay="${k}"`)).join('')}</div>
        <p class="secure">${I('lock', 16)} Opens your UPI app to approve. If it times out, we retry or you can switch app. No autopay mandate is set up.</p>
        <p class="invoice">GST invoice issued by Raw Expeditions Pvt. Ltd., Mumbai. Demo pricing.</p>
      </div>
      <div class="cta-bar"><div><b>${inr(due)}</b> <small>${b.pay === 'Pay at pickup' ? 'due now' : 'total'}</small><small class="muted block">${b.pay === 'UPI' ? 'via ' + st.upi : b.pay}</small></div>
        <button class="btn primary" data-action="pay">${b.pay === 'UPI' ? 'Pay with ' + (st.upi === 'Other UPI app' ? 'UPI' : st.upi) : 'Confirm & pay'}</button></div>` };
  };

  T.confirmed = () => {
    const t = st.trips[0];
    const name = t.kind === 'caravan' ? byId(D.caravans, t.id).name : byId(D.parks, t.id).name;
    return { html: `
      <div class="confirm">
        ${bsteps(3)}
        <div class="sig" aria-hidden="true"><svg viewBox="0 0 300 64" preserveAspectRatio="none"><path class="road" d="M18 44 C 90 20, 170 60, 270 36"/></svg>
          <div style="position:absolute;left:0;right:52px;top:14px;height:40px"><span class="van" style="position:absolute;left:0;top:0;width:44px;margin-left:-4px;color:var(--ink)">${I('caravan', 34)}</span></div>
          <span class="halt" style="position:absolute;right:16px;top:20px">${TCT.padav(26)}</span></div>
        <p class="eyebrow">Booking confirmed</p>
        <h2 class="h-display">Your padav is waiting.</h2>
        <div class="ticket big">
          <div class="row between"><small class="eyebrow">Booking</small><b class="mono">${t.ref}</b></div>
          <h3>${name}</h3>
          <p class="meta">${t.start} → ${t.end} · ${t.nights} nights</p>
          <div class="tear"></div>
          <div class="row between"><span>Paid</span><b>${inr(t.paid || t.total)}</b></div>
        </div>
        <h3 class="h-sec left">Before you go</h3>
        <ul class="ticks left"><li>${I('doc', 16)}Upload licence and ID (2 min)</li><li>${I('chat', 16)}Your host will message you on WhatsApp</li><li>${I('pin', 16)}Directions and pitch number unlock 24 h before</li></ul>
        <button class="btn primary block" data-go="t/trips">See my trips</button>
        <button class="btn ghost block" data-go="t/explore">Keep exploring</button>
      </div>` };
  };

  T.trips = () => {
    const up = st.trips.filter(t => !t.past), past = st.trips.filter(t => t.past);
    const row = t => { const it = t.kind === 'caravan' ? byId(D.caravans, t.id) : byId(D.parks, t.id); const rv = st.myReviews.find(r => r.ref === t.ref); return `<div class="trip"><div class="mini-art">${P(it.scene, it.id, { vehicle: it.body, h: 120 })}</div><div class="grow"><small class="eyebrow">${t.past ? 'Completed' : 'Upcoming'} · ${t.ref}</small><b>${it.name}</b><small>${t.start} → ${t.end} · ${t.nights} nights</small>
      ${t.past ? (rv ? `<small class="reviewed">${'★'.repeat(rv.stars)} Reviewed</small>` : `<button class="link" data-go="t/review/${t.ref}">Write a review</button>`) : `<button class="link" data-go="t/support">Tour support</button>`}</div></div>`; };
    return { nav: 'trips', html: `${bar('My trips')}
      <div class="pad">
        <h3 class="h-sec">Upcoming</h3>
        ${up.length ? up.map(row).join('') : `<div class="empty-card">${I('caravan', 32)}<p>No trips booked yet.</p><button class="btn secondary" data-go="t/explore">Find a caravan</button></div>`}
        <h3 class="h-sec">Past</h3>${past.map(row).join('')}
      </div>` };
  };

  const bsteps = n => `<ol class="bsteps">${['Dates & guests', 'Review & pay', 'Confirmed'].map((l, i) => `<li class="${i < n ? 'on' : ''}${i === n - 1 ? ' cur' : ''}"><span>${i < n - 1 ? '✓' : i + 1}</span>${l}</li>`).join('')}</ol>`;

  // ---------- search, filters & compare ----------
  const BASES = { 'spiti-nomad': [32.24, 77.19], 'dune-drifter': [26.91, 70.91], 'konkan-cruiser': [15.49, 73.83], 'tribe-trailer': [32.04, 76.72], 'coorg-canopy': [12.97, 77.59] };
  const CITIES = { Manali: [32.24, 77.19], Delhi: [28.61, 77.21], Jaisalmer: [26.91, 70.91], Panaji: [15.49, 73.83], Bengaluru: [12.97, 77.59] };
  const kmBetween = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const coordsOf = (kind, it) => kind === 'caravan' ? BASES[it.id] : [it.lat, it.lng];
  const CAR_TAGS = ['Toilet', 'Shower', 'Kitchen', 'Heater', 'AC', 'Solar', 'Pet friendly', '4x4'];
  const CAL_TYPES = ['Exact dates', 'Flexible ±3 days', 'Weekends', 'Any time'];
  const NEAR_KM = 300;
  const projX = lng => ((lng - 67) / (90 - 67)) * 100, projY = lat => ((36 - lat) / (36 - 8)) * 100;

  function freeFor(c) {
    // Availability for the calendar type picked in filters (December 2026).
    const f = st.f, b = st.booking, bk = c.booked || [];
    const n = Math.max(1, (b.end || b.start + 1) - b.start);
    const windowFree = s => { for (let d = s; d < s + n; d++) if (d < 1 || d > 31 || bk.includes(d)) return false; return true; };
    if (f.cal === 'Exact dates') return windowFree(b.start);
    if (f.cal === 'Flexible ±3 days') { for (let o = -3; o <= 3; o++) if (windowFree(b.start + o)) return true; return false; }
    if (f.cal === 'Weekends') { for (let d = 5; d <= 31; d += 7) if (!bk.includes(d) && !bk.includes(d + 1)) return true; return false; } // 5 Dec 2026 is a Saturday
    return bk.length < 31;
  }
  function nextFree(c) { const bk = c.booked || []; for (let d = 1; d <= 31; d++) if (!bk.includes(d)) return d; return null; }

  function filtered(kind) {
    const f = st.f;
    let list = (kind === 'caravan' ? D.caravans : D.parks).map(it => ({ it, km: Math.round(kmBetween([D.me.lat, D.me.lng], coordsOf(kind, it))) }));
    list = list.filter(({ it, km }) =>
      (f.region === 'All India' || it.region === f.region) &&
      (!f.near || km <= NEAR_KM) &&
      it.rate <= f.price &&
      it.rating >= f.rating &&
      (kind !== 'caravan' || (it.sleeps >= f.sleeps && freeFor(it))) &&
      f.amen.every(a => kind === 'caravan' ? (CAR_TAGS.includes(a) ? it.tags.includes(a) : true) : (D.amenityIcon[a] ? it.amenities.includes(a) : true)));
    if (f.near) list.sort((a, b) => a.km - b.km);
    return list;
  }
  const filterCount = () => { const f = st.f; return (f.region !== 'All India') + f.near + (f.cal !== 'Exact dates') + (f.sleeps > 1) + (f.price < 20000) + (f.rating > 0) + f.amen.length; };

  function filtersSheet() {
    const f = st.f, park = st.tab === 'parks';
    const amen = park ? Object.keys(D.amenityIcon) : CAR_TAGS;
    const n = filtered(park ? 'park' : 'caravan').length;
    return `<div class="sheet-back" data-close></div>
      <section class="sheet-panel" role="dialog" aria-label="Filters">
        <div class="sheet-grip"></div>
        <div class="row between"><h2 class="h-sec flush">Filters</h2><button class="icon-btn" data-close aria-label="Close">${I('close', 22)}</button></div>
        <div class="sheet-scroll">
          <h3 class="f-h">Location</h3>
          <div class="chips">${D.regions.map(r => chip(r, f.region === r, `data-f="region" data-val="${r}"`)).join('')}</div>
          <button class="opt sel${f.near ? ' on' : ''}" data-f-toggle="near">${I('pin', 22)}<div><b>Near me</b><small>Within ${NEAR_KM} km of ${D.me.place} (demo location), closest first</small></div><span class="check-box">${f.near ? I('check', 14) : ''}</span></button>
          ${park ? '' : `<h3 class="f-h">Dates</h3>
          <div class="chips">${CAL_TYPES.map(c => chip(c, f.cal === c, `data-f="cal" data-val="${c}"`)).join('')}</div>
          <p class="fine">${f.cal === 'Exact dates' ? `Showing caravans free ${st.booking.start}–${st.booking.end || st.booking.start + 1} Dec. Change dates in the booking calendar.` : f.cal === 'Flexible ±3 days' ? 'Shows caravans free within three days either side of your dates.' : f.cal === 'Weekends' ? 'Shows caravans with at least one free weekend in December.' : 'Shows every caravan with any free night.'}</p>
          <h3 class="f-h">Guests</h3>
          <div class="stepper flush"><div><b>${f.sleeps} guest${f.sleeps > 1 ? 's' : ''}</b><small>Caravans that sleep at least this many</small></div><button class="icon-btn" data-f-sleeps="-1" aria-label="Fewer">${I('minus', 18)}</button><b class="count">${f.sleeps}</b><button class="icon-btn" data-f-sleeps="1" aria-label="More">${I('plus', 18)}</button></div>`}
          <h3 class="f-h">Price per night</h3>
          <div class="rate"><b>${f.price >= 20000 ? 'Any price' : 'Up to ' + inr(f.price)}</b><input type="range" min="1000" max="20000" step="500" value="${f.price}" data-f-price aria-label="Maximum price per night"></div>
          <h3 class="f-h">${park ? 'Amenities' : 'On board'}</h3>
          <div class="chips">${amen.map(a => chip(a === 'Road access for big vehicles' ? 'Big-vehicle access' : a, f.amen.includes(a), `data-f-amen="${a}"`)).join('')}</div>
          <h3 class="f-h">Rating</h3>
          <div class="chips">${[[0, 'Any'], [4.5, '4.5+'], [4.8, '4.8+']].map(([v, l]) => chip(l, f.rating === v, `data-f="rating" data-val="${v}"`)).join('')}</div>
        </div>
        <div class="row gap sheet-foot"><button class="btn ghost" data-f-clear>Clear all</button><button class="btn primary grow" data-close>Show ${n} ${park ? 'park' : 'caravan'}${n === 1 ? '' : 's'}</button></div>
      </section>`;
  }

  T.compare = () => {
    const list = st.compare.map(id => byId(D.caravans, id)).filter(Boolean);
    if (!list.length) return { html: `${bar('Compare', true)}<div class="pad"><div class="empty-card">${I('compare', 32)}<p>Tick "Compare" on up to three caravans.</p><button class="btn secondary" data-go="t/explore">Pick caravans</button></div></div>` };
    const best = (vals, hi) => { const m = hi ? Math.max(...vals) : Math.min(...vals); return vals.map(v => v === m && vals.length > 1); };
    const rows = [
      ['Price / night', list.map(c => inr(c.rate)), best(list.map(c => c.rate), false)],
      ['Rating', list.map(c => '★ ' + c.rating.toFixed(1)), best(list.map(c => c.rating), true)],
      ['Sleeps', list.map(c => c.sleeps), best(list.map(c => c.sleeps), true)],
      ['Type', list.map(c => c.type)],
      ['Gearbox', list.map(c => c.gearbox)],
      ['Fuel', list.map(c => c.fuel)],
      ['Drive', list.map(c => c.drive)],
      ['Self drive', list.map(c => c.use.includes('Self drive') ? '✓' : '—')],
      ['Delivered to a park', list.map(c => c.use.includes('Delivered to a park') ? '✓' : '—')],
      ...['Toilet', 'Shower', 'Kitchen', 'Heater', 'AC'].map(t => [t, list.map(c => c.tags.includes(t) ? '✓' : '—')]),
      ['Next free night', list.map(c => nextFree(c) + ' Dec')],
      ['Pick-up', list.map(c => c.base.split(',')[0])]
    ];
    return { html: `${bar('Compare caravans', true)}
      <div class="cmp-wrap">
        <table class="cmp" style="--cols:${list.length}">
          <thead><tr><th scope="col"><span class="sr">Feature</span></th>${list.map(c => `<th scope="col"><div class="cmp-art">${P(c.scene, c.id, { vehicle: c.body, h: 120 })}</div><b>${c.name}</b><button class="link" data-cmp="${c.id}">Remove</button></th>`).join('')}</tr></thead>
          <tbody>${rows.map(([l, v, hl]) => `<tr><th scope="row">${l}</th>${v.map((x, i) => `<td class="${hl && hl[i] ? 'win' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody>
          <tfoot><tr><th></th>${list.map(c => `<td><button class="btn primary small-btn" data-action="book-caravan" data-id="${c.id}">Book</button><button class="link" data-go="t/view/${c.id}">360° view</button></td>`).join('')}</tr></tfoot>
        </table>
      </div>
      ${list.length < 3 ? `<p class="fine center pad-x">You can add ${3 - list.length} more from Explore.</p>` : ''}` };
  };

  // ---------- 360° view & touring guide ----------
  T.view = id => {
    const c = byId(D.caravans, id) || D.caravans[0];
    const v = st.view; if (v.id !== c.id) { v.id = c.id; v.spot = 0; }
    const F = TCT.faces(c.body);
    const dims = c.body === 'trailer' ? [240, 100, 96] : c.body === 'campervan' ? [250, 108, 96] : [290, 116, 104];
    const [L, H, W] = dims;
    const zones = D.layouts[c.body];
    const z = zones[v.spot] || zones[0];
    const outside = `
      <div class="stage3d" data-stage aria-label="Drag to turn the caravan">
        <div class="box3d" data-box style="--L:${L}px;--H:${H}px;--W:${W}px;transform:rotateX(-14deg) rotateY(${v.rot}deg)">
          <div class="f3 f-left">${F.left}</div><div class="f3 f-right">${F.right}</div>
          <div class="f3 f-front">${F.front}</div><div class="f3 f-back">${F.back}</div>
          <div class="f3 f-roof">${F.roof}</div><div class="f3 f-floor"></div>
        </div>
        <div class="ground3d"></div>
      </div>
      <div class="row center-row gap">
        <button class="icon-btn ring" data-rot="-45" aria-label="Turn left">${I('back', 20)}</button>
        <button class="btn secondary" data-action="spin">${I('rotate', 18)} ${st.spinning ? 'Stop' : 'Auto spin'}</button>
        <button class="icon-btn ring" data-rot="45" aria-label="Turn right">${I('chevron', 20)}</button>
      </div>
      <p class="fine center">Drag to turn. Photo-real 360° tours replace this model once hosts upload them.</p>`;
    const inside = `
      <div class="plan2d" aria-label="Floor plan">
        ${zones.map((q, i) => `<button class="zone${q.dot ? ' dot' : ''}${i === v.spot ? ' on' : ''}" style="left:${q.x}%;top:${q.y}%;${q.dot ? '' : `width:${q.w}%`}" data-spot="${i}" aria-pressed="${i === v.spot}"><span>${q.dot ? i + 1 : q.n}</span></button>`).join('')}
        <span class="plan-front">FRONT ▸</span>
      </div>
      <div class="guide-card"><p class="eyebrow">Touring guide · ${v.spot + 1} of ${zones.length}</p><h3>${z.n}</h3><p>${z.guide}</p>
        <div class="row between"><button class="btn ghost" data-spot="${(v.spot + zones.length - 1) % zones.length}">Previous</button><button class="btn secondary" data-spot="${(v.spot + 1) % zones.length}">Next</button></div></div>`;
    return { html: `${bar('360° view', true)}
      <div class="pad">
        <p class="eyebrow">${c.type} · sleeps ${c.sleeps}</p><h2 class="h-display">${c.name}</h2>
        <div class="seg two" role="tablist">${[['out', 'Outside 360°', 'cube'], ['in', 'Inside & guide', 'map']].map(([k, l, ic]) => `<button role="tab" aria-selected="${v.tab === k}" data-vtab="${k}">${I(ic, 18)}${l}</button>`).join('')}</div>
        ${v.tab === 'out' ? outside : inside}
      </div>
      <div class="cta-bar"><div><b>${inr(c.rate)}</b> <small>/ night</small><small class="muted block">plus fees and GST, shown before you pay</small></div><button class="btn primary" data-action="book-caravan" data-id="${c.id}">Reserve</button></div>` };
  };

  // ---------- route builder ----------
  T.builder = () => {
    const r = st.route;
    const start = CITIES[r.from];
    const pts = [start, ...r.stops.map(([id]) => { const p = byId(D.parks, id); return [p.lat, p.lng]; })];
    let km = 0; for (let i = 1; i < pts.length; i++) km += kmBetween(pts[i - 1], pts[i]) * 1.3;
    const nights = r.stops.reduce((a, s) => a + s[1], 0);
    const parkCost = r.stops.reduce((a, [id, n]) => a + byId(D.parks, id).rate * n, 0);
    const c = byId(D.caravans, r.caravan);
    // fit the route into the box with padding, keeping a sensible minimum span
    const las = pts.map(p => p[0]), los = pts.map(p => p[1]);
    let la0 = Math.min(...las), la1 = Math.max(...las), lo0 = Math.min(...los), lo1 = Math.max(...los);
    const span = Math.max(la1 - la0, (lo1 - lo0) * 0.55, 1.2), cla = (la0 + la1) / 2, clo = (lo0 + lo1) / 2;
    const fx = lo => 50 + ((lo - clo) / (span / 0.55)) * 80, fy = la => 50 - ((la - cla) / span) * 76;
    const poly = pts.map(([la, lo]) => fx(lo).toFixed(1) + ',' + fy(la).toFixed(1)).join(' ');
    const avail = D.parks.filter(p => !r.stops.some(s => s[0] === p.id));
    return { html: `${bar('Route builder', true)}
      <div class="mini-chart">
        <svg class="contour-bg" aria-hidden="true"><rect width="100%" height="100%" fill="url(#tct-contour)"/></svg>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${poly}" class="route-line"/></svg>
        ${pts.map(([la, lo], i) => `<span class="rp${i ? '' : ' start'}" style="left:${fx(lo).toFixed(1)}%;top:${fy(la).toFixed(1)}%" title="${i ? byId(D.parks, r.stops[i - 1][0]).name : r.from}">${i || '★'}</span>`).join('')}
        <span class="chart-label" style="left:6%;top:12%">${r.from}</span>
        <div class="compass" style="right:10px;top:10px;position:absolute">${TCT.compassRing(40)}</div>
      </div>
      <div class="pad">
        <div class="route-sum"><div><b>${nights}</b><small>nights</small></div><div><b>~${Math.round(km / 10) * 10}</b><small>km</small></div><div><b>~${Math.round(km / 45)}</b><small>hrs driving</small></div><div><b>${inr(parkCost)}</b><small>parks</small></div></div>
        <h3 class="h-sec">Start from</h3>
        <div class="chips">${Object.keys(CITIES).map(k => chip(k, r.from === k, `data-rfrom="${k}"`)).join('')}</div>
        <h3 class="h-sec">Your stops</h3>
        ${r.stops.length ? `<ol class="stops-list">${r.stops.map(([id, n], i) => { const p = byId(D.parks, id); return `
          <li><span class="num">${i + 1}</span><div class="grow"><b>${p.name}</b><small>${p.place.split(',').slice(-1)[0].trim()} · ${inr(p.rate)}/night</small>
            <div class="nights"><button class="icon-btn sm" data-rn="${i}" data-d="-1" aria-label="One night less">${I('minus', 14)}</button><span>${n} night${n > 1 ? 's' : ''}</span><button class="icon-btn sm" data-rn="${i}" data-d="1" aria-label="One night more">${I('plus', 14)}</button></div></div>
            <div class="col"><button class="icon-btn sm" data-rmove="${i}" data-d="-1" aria-label="Move up" ${i ? '' : 'disabled'}>${I('up', 16)}</button><button class="icon-btn sm" data-rmove="${i}" data-d="1" aria-label="Move down" ${i < r.stops.length - 1 ? '' : 'disabled'}>${I('down', 16)}</button></div>
            <button class="icon-btn sm" data-rdel="${i}" aria-label="Remove stop">${I('trash', 16)}</button></li>`; }).join('')}</ol>` : '<p class="muted">Add a park below to start your route.</p>'}
        <h3 class="h-sec">Add a stop</h3>
        <div class="chips">${avail.map(p => `<button class="chip" data-radd="${p.id}">${I('plus', 14)}${p.name}</button>`).join('')}</div>
        <h3 class="h-sec">Your caravan</h3>
        <div class="scroll-x cards-x">${D.caravans.map(x => `<button class="mini${x.id === r.caravan ? ' sel-mini' : ''}" data-rcar="${x.id}"><div class="mini-art">${P(x.scene, x.id, { vehicle: x.body, h: 120 })}</div><div><b>${x.name}</b><small>${inr(x.rate)} / night</small></div></button>`).join('')}</div>
        <p class="fine">Distances are straight-line × 1.3 for roads. Raw Expeditions checks every route before you go.</p>
      </div>
      <div class="cta-bar"><div><b>${inr(c.rate * Math.max(nights, 1) + parkCost)}</b> <small>before fees</small><small class="muted block">${c.name} + ${r.stops.length} park${r.stops.length === 1 ? '' : 's'}</small></div>
        <button class="btn primary" data-action="book-route" ${r.stops.length ? '' : 'disabled'}>Book route</button></div>` };
  };

  // ---------- reviews ----------
  T.review = ref => {
    const t = st.trips.find(x => x.ref === ref) || st.trips.find(x => x.past);
    const it = t.kind === 'caravan' ? byId(D.caravans, t.id) : byId(D.parks, t.id);
    const d = st.draft.ref === t.ref ? st.draft : (st.draft = { ref: t.ref, stars: 5, likes: [], text: '' });
    const likes = t.kind === 'caravan' ? ['Spotless', 'Easy to drive', 'Warm at night', 'Great host', 'As pictured'] : ['Level pitches', 'Hookup worked', 'Clean toilets', 'Great host', 'Scenic'];
    return { html: `${bar('Write a review', true)}
      <div class="pad">
        <div class="summary-chip">${P(it.scene, it.id, { vehicle: it.body, h: 120 })}<div><small class="eyebrow">${t.start} → ${t.end}</small><b>${it.name}</b></div></div>
        <h3 class="h-sec">How was it?</h3>
        <div class="stars-in" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map(n => `<button role="radio" aria-checked="${d.stars === n}" aria-label="${n} star${n > 1 ? 's' : ''}" data-star="${n}" class="${n <= d.stars ? 'on' : ''}">${I('star', 34, n <= d.stars ? 'fill' : '')}</button>`).join('')}</div>
        <h3 class="h-sec">What stood out</h3>
        <div class="chips">${likes.map(l => chip(l, d.likes.includes(l), `data-like="${l}"`)).join('')}</div>
        <label class="field"><span>Tell the tribe more</span><textarea rows="4" data-draft placeholder="What should the next traveller know?">${esc(d.text)}</textarea></label>
        <p class="fine">Your review is saved in your dashboard. +100 Tribe points.</p>
      </div>
      <div class="cta-bar"><button class="btn ghost" data-back>Later</button><button class="btn primary" data-action="submit-review">Post review</button></div>` };
  };

  // ---------- support ----------
  const BOT = [
    [/cancel|refund/i, 'Free cancellation up to 7 days before check-in. After that the host\'s policy applies. Want me to open your trips?', ['Open my trips']],
    [/hook|power|electric/i, 'Plug the 16 A lead into the park post first, then into the caravan. Unplug in the reverse order. Parks with power show the lightning icon.', ['Find parks with power']],
    [/licen|driv/i, 'Most campervans and motorhomes under 3.5 t drive on a normal car (LMV) licence. We check it once via DigiLocker before pickup.', []],
    [/pet|dog|cat/i, 'Use the "Pet friendly" filter on caravans and parks. Some hosts ask for a small cleaning fee.', ['Show pet-friendly parks']],
    [/breakdown|stuck|accident|emergency|sos/i, 'If anyone is hurt or in danger, press SOS now: it shares your location with our 24×7 desk and shows 112. For a breakdown, I\'m raising a roadside ticket.', ['Open SOS']],
    [/waste|dump|toilet/i, 'Empty waste only at a dump point. Parks marked "Waste disposal" have one.', []]
  ];
  function botReply(text) {
    for (const [re, a, q] of BOT) if (re.test(text)) return { a, q };
    return { a: 'I can help with bookings, hookups, licences, pets, cancellations and roadside help. Or tap "Talk to a person" and someone from the Tribe desk will reply.', q: ['Talk to a person'] };
  }

  T.support = () => {
    const tab = st.supTab;
    let body = '';
    if (tab === 'chat') body = `
      <div class="chat" aria-live="polite">${st.chat.map(m => `<div class="msg ${m.me ? 'me' : 'bot'}">${m.me ? '' : '<span class="avatar sm">TT</span>'}<p>${esc(m.text)}</p></div>`).join('')}</div>
      <div class="chips quick">${(st.chat[st.chat.length - 1].q || []).map(q => `<button class="chip" data-quick="${q}">${q}</button>`).join('')}</div>
      <form class="chat-in" data-chat-form><input type="text" placeholder="Ask the Tribe assistant…" aria-label="Message" data-chat><button class="icon-btn" aria-label="Send">${I('send', 20)}</button></form>`;
    if (tab === 'faq') body = `<div class="faqs">${D.faqs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`;
    if (tab === 'contact') body = `
      <div class="options">
        <div class="opt">${I('inbox', 22)}<div><b>Help desk</b><small>Raise a ticket. We reply within 4 hours.</small></div></div>
      </div>
      <label class="field"><span>Topic</span><select data-ticket-topic>${['Booking', 'Payment or refund', 'Caravan problem', 'Park problem', 'Something else'].map(o => `<option>${o}</option>`).join('')}</select></label>
      <label class="field"><span>What happened?</span><textarea rows="3" data-ticket placeholder="Booking ref and details"></textarea></label>
      <button class="btn primary block" data-action="ticket">Send to help desk</button>
      ${st.ticket ? `<p class="fine">Ticket <b>${st.ticket}</b> is open. We'll reply on WhatsApp and email.</p>` : ''}
      <div class="options mt">
        <div class="opt">${I('mail', 22)}<div><b>Email support</b><small>Address goes live at launch</small></div></div>
        <div class="opt">${I('phone', 22)}<div><b>Call support</b><small>24 × 7 line goes live at launch</small></div></div>
      </div>`;
    const onTour = st.trips.some(t => !t.past);
    return { html: `${bar('Help & support', true)}
      <div class="pad">
        <button class="sos" data-overlay="sos">${I('sos', 26)}<div><b>SOS emergency</b><small>${onTour ? 'You have a trip coming up. ' : ''}Shares your live location with the Tribe desk and shows 112</small></div></button>
        <div class="seg three" role="tablist">${[['chat', 'AI chat', 'chat'], ['faq', 'FAQs', 'help'], ['contact', 'Help desk', 'inbox']].map(([k, l, ic]) => `<button role="tab" aria-selected="${tab === k}" data-stab="${k}">${I(ic, 18)}${l}</button>`).join('')}</div>
        ${body}
      </div>` };
  };

  function sosSheet() {
    return `<div class="sheet-back" data-close></div>
      <section class="sheet-panel sos-panel" role="alertdialog" aria-label="SOS">
        ${st.sosSent ? `<div class="stamp danger">${I('check', 36)}</div><h2 class="h-display center">Help is on the way</h2>
          <p class="center muted">Your location was shared with the Tribe 24×7 desk and your host. We are calling you now.</p>
          <p class="center"><b>Emergency services: 112</b></p>
          <button class="btn secondary block" data-close data-sos-reset>Close</button>`
        : `<h2 class="h-display center">Send an SOS?</h2>
          <p class="center muted">We share your live location with the Tribe desk and your host, and call you straight back. If anyone is hurt, also call 112.</p>
          <button class="sos-big" data-action="sos-send">SOS</button>
          <button class="btn ghost block" data-close>Cancel</button>
          <p class="fine center">Demo: nothing is sent.</p>`}
      </section>`;
  }

  // ---------- customer dashboard ----------
  T.me = () => {
    const pts = st.points;
    const tiers = D.tiers; let ti = 0; tiers.forEach((t, i) => { if (pts >= t[1]) ti = i; });
    const next = tiers[ti + 1];
    const nights = st.trips.reduce((a, t) => a + t.nights, 0);
    const up = st.trips.find(t => !t.past);
    const toReview = st.trips.find(t => t.past && !st.myReviews.some(r => r.ref === t.ref));
    return { nav: 'me', html: `
      <div class="me-head">
        <div class="host big"><span class="avatar">AK</span><div><b>Aditi Kulkarni</b><small>+91 ${esc(st.phone)} · Pune · Member since 2026</small></div></div>
        <div class="me-stats"><div><b>${st.trips.length}</b><small>Trips</small></div><div><b>${nights}</b><small>Nights on the road</small></div><div><b>${pts.toLocaleString('en-IN')}</b><small>Tribe points</small></div></div>
      </div>
      <div class="pad">
        ${up ? `<div class="alert ok" data-go="t/support">${I('chat', 20)}<div><b>Tour support is on</b><small>${up.start} trip · chat, call or SOS any time</small></div>${I('chevron', 18)}</div>` : ''}
        <div class="quick-grid">
          ${[['New booking', 'search', 't/explore'], ['Booking history', 'trips', 't/trips'], ['Route builder', 'route', 't/builder'], ['Support', 'help', 't/support']].map(([l, ic, to]) => `<button data-go="${to}">${I(ic, 24)}<span>${l}</span></button>`).join('')}
        </div>

        <h3 class="h-sec">Rewards</h3>
        <div class="reward">
          <div class="row between"><div><small class="eyebrow light">Your tier</small><b>${tiers[ti][0]}</b></div>${I('gift', 28)}</div>
          ${next ? `<div class="occ light"><span style="width:${Math.min(100, ((pts - tiers[ti][1]) / (next[1] - tiers[ti][1])) * 100).toFixed(0)}%"></span></div><small>${(next[1] - pts).toLocaleString('en-IN')} points to ${next[0]}. 1 point per ₹100 spent, 100 per review.</small>` : '<small>Top tier reached.</small>'}
          <button class="btn secondary light-btn" data-toast="Redeem at checkout: 100 points = ₹100 off">Redeem points</button>
        </div>

        <h3 class="h-sec">My reviews</h3>
        ${toReview ? `<div class="alert" data-go="t/review/${toReview.ref}">${I('star', 20)}<div><b>Review your ${(toReview.kind === 'caravan' ? byId(D.caravans, toReview.id) : byId(D.parks, toReview.id)).name} trip</b><small>Earn 100 points</small></div>${I('chevron', 18)}</div>` : ''}
        ${st.myReviews.length ? st.myReviews.map(r => `<blockquote class="review"><p>${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)} · <b>${r.name}</b></p>${r.likes.length ? `<p class="small muted">${r.likes.join(' · ')}</p>` : ''}${r.text ? `<p>"${esc(r.text)}"</p>` : ''}<footer>${r.date}</footer></blockquote>`).join('') : (toReview ? '' : '<p class="muted">Reviews you write are saved here.</p>')}

        <h3 class="h-sec">Tribe Circle</h3>
        <p class="muted small">Ask and answer with travellers who have been there.</p>
        ${D.community.slice(0, 2).map(q => `<button class="thread" data-go="t/community"><span class="pill">${q.tag}</span><b>${q.q}</b><small>${q.answers} answers · asked by ${q.by}</small></button>`).join('')}
        <button class="btn secondary block" data-go="t/community">${I('users', 18)} Open Tribe Circle</button>

        <h3 class="h-sec">Account</h3>
        <ul class="menu flush">
          <li><button data-toast="Profile editing is part of the full build">${I('user', 20)}<span>Edit profile<small>Name, photo, emergency contact</small></span>${I('chevron', 18)}</button></li>
          <li><button data-toast="Payment methods are kept by the payment gateway, not on the phone">${I('card', 20)}<span>Payment methods<small>UPI · aditi@okbank (sample)</small></span>${I('chevron', 18)}</button></li>
          <li><button data-toast="Two-step sign-in is on">${I('lock', 20)}<span>Privacy & security<small>Two-step sign-in on · download or delete my data</small></span>${I('chevron', 18)}</button></li>
          <li><button data-go="p/role">${I('switch', 20)}<span>Switch to the Partner app<small>List a caravan or open your land</small></span>${I('chevron', 18)}</button></li>
          <li><button data-action="theme">${I('settings', 20)}<span>Display mode<small>${({ night: 'Campfire night', stars: 'Star-gazing (red only)' })[document.documentElement.dataset.theme] || 'Day'} · tap to change</small></span>${I('chevron', 18)}</button></li>
          <li><button data-action="intro">${I('caravan', 20)}<span>Play the intro<small>The opening film</small></span>${I('chevron', 18)}</button></li>
          <li><button data-action="reset">${I('close', 20)}<span>Reset demo<small>Clears trips, reviews and requests</small></span>${I('chevron', 18)}</button></li>
        </ul>

        <div class="by-raw block-raw"><img src="${RAW_LOGO}" alt="Raw Expeditions" width="74" height="38"><span>The Caravan Tribe is a Raw Expeditions company</span></div>
        <h3 class="h-sec">Feedback & suggestions</h3>
        <label class="field flush"><span class="sr">Your suggestion</span><textarea rows="3" data-feedback placeholder="What should we build next? Where do you want a park?">${esc(st.feedback)}</textarea></label>
        <button class="btn secondary block" data-action="feedback">${I('bulb', 18)} Send to the team</button>
      </div>` };
  };

  T.community = () => ({ html: `${bar('Tribe Circle', true)}
    <div class="pad">
      <form class="chat-in flush" data-ask-form><input type="text" placeholder="Ask the tribe a question…" aria-label="Your question" data-ask><button class="icon-btn" aria-label="Post">${I('send', 20)}</button></form>
      ${st.asked.concat(D.community).map(q => `<article class="thread static"><span class="pill">${q.tag}</span><b>${esc(q.q)}</b><small>${q.answers} answer${q.answers === 1 ? '' : 's'} · asked by ${q.by}</small></article>`).join('')}
      <p class="fine center">Community posts are moderated by the Tribe team.</p>
    </div>` });

  function tourOverlay() {
    const steps = [
      ['.search', 'Search a place', 'Type a destination, or open the parks map.'],
      ['.filter-btn', 'Filters', 'Near me, dates, guests, price, amenities and rating, all in one sheet.'],
      ['.seg', 'Caravans, parks, routes', 'Rent a caravan, book a park pitch, or follow a ready-made route.'],
      ['.cmp-btn', 'Compare', 'Tick up to three caravans to see them side by side.']
    ];
    const s = steps[st.tour - 1];
    return { sel: s[0], html: `<div class="tour-ring" data-ring></div><div class="tour-card" data-tour-card><p class="eyebrow">Quick tour · ${st.tour} of ${steps.length}</p><h3>${s[1]}</h3><p>${s[2]}</p>
      <div class="row between"><button class="btn ghost" data-tour="skip">Skip</button><button class="btn primary" data-tour="next">${st.tour < steps.length ? 'Next' : 'Start exploring'}</button></div></div>`, last: steps.length };
  }

  // ---------- guided choice: find my caravan ----------
  const QUIZ = [
    ['Who is coming?', [['Just two of us', 'Partner, friend or solo', 'users', 2], ['Family or group', 'Three to six people', 'users', 4]]],
    ['What does the trip look like?', [['High mountains', 'Cold nights, passes, snow', 'compass', 'Himachal'], ['Desert or coast', 'Warm days, long roads', 'route', 'warm'], ['Stay put in one park', 'No driving, we set it up', 'land', 'park']]],
    ['How much comfort?', [['Simple and cosy', 'Kitchen, bed, the basics', 'bed', 'basic'], ['Bathroom on board', 'Toilet and shower inside', 'shower', 'loo']]]
  ];
  T.quiz = () => {
    const z = st.quiz;
    if (z.step < QUIZ.length) {
      const [q, opts] = QUIZ[z.step];
      return { html: `${bar('Find my caravan', true)}
        <div class="pad">
          <div class="steps" aria-label="Question ${z.step + 1} of ${QUIZ.length}">${QUIZ.map((_, i) => `<span class="${i <= z.step ? 'on' : ''}"></span>`).join('')}</div>
          <p class="eyebrow">Question ${z.step + 1} of ${QUIZ.length}</p>
          <h2 class="quiz-q">${q}</h2>
          <div class="quiz-opts">${opts.map(([l, sub, ic], i) => `<button data-qa="${i}">${I(ic, 24)}<span>${l}<small>${sub}</small></span></button>`).join('')}</div>
        </div>` };
    }
    const [who, where, comfort] = z.a.map((i, k) => QUIZ[k][1][i][3]);
    const score = c => (c.sleeps >= who ? 3 : -5) + (where === 'Himachal' && c.region === 'Himachal' ? 3 : 0) + (where === 'warm' && c.region !== 'Himachal' ? 3 : 0) + (where === 'park' && c.use.includes('Delivered to a park') ? 3 : 0) + (where === 'park' && !c.use.includes('Self drive') ? 2 : 0) + (comfort === 'loo' && c.tags.includes('Toilet') ? 3 : 0) + (comfort === 'basic' && !c.tags.includes('AC') ? 1 : 0);
    const ranked = D.caravans.slice().sort((a, b) => score(b) - score(a));
    return { html: `${bar('Your match', true)}
      <div class="pad">
        <p class="eyebrow">Best fit for you</p>
        <h2 class="quiz-q">${ranked[0].name}</h2>
        <div class="match">${caravanCard(ranked[0])}</div>
        <h3 class="h-sec">Also worth a look</h3>
        <div class="scroll-x cards-x">${ranked.slice(1, 3).map(x => `<button class="mini" data-go="t/caravan/${x.id}"><div class="mini-art">${P(x.scene, x.id, { vehicle: x.body, h: 120 })}</div><div><b>${x.name}</b><small>${x.type} · sleeps ${x.sleeps}</small></div></button>`).join('')}</div>
        <button class="btn ghost block" data-action="quiz-again">Start again</button>
      </div>` };
  };

  // ---------- partner screens ----------
  const Pp = {};

  Pp.role = () => ({ html: `${bar('', true)}
    <div class="pad">
      ${TCT.logo(32)}
      <p class="eyebrow mt">Tribe Partner</p>
      <h2 class="h-display">Earn from what you already have.</h2>
      <p class="muted">Two ways to join. You can add the other later.</p>
      <button class="role" data-action="role" data-role="caravan">
        <div class="role-art">${S('desert', 'role-c', { vehicle: 'campervan', h: 150 })}</div>
        <div><p class="eyebrow">List & earn</p><b>I own a caravan</b><small>Individual owners and fleets. Rent it self-drive, or let us deliver it to parks.</small></div></button>
      <button class="role" data-action="role" data-role="land">
        <div class="role-art">${S('forest', 'role-l', { h: 150 })}</div>
        <div><p class="eyebrow">Open your gates</p><b>I have land or a park</b><small>Farms, resorts, campsites and private land. Host caravans for the night.</small></div></button>
    </div>` });

  const steps = (n, of) => `<div class="steps" aria-label="Step ${n} of ${of}">${Array.from({ length: of }, (_, i) => `<span class="${i < n ? 'on' : ''}"></span>`).join('')}</div>`;

  Pp.caravan = step => {
    const o = st.onb; step = +step || 1; o.role = 'caravan';
    const commission = byId(D.plans, st.plan).commission / 100;
    const est = o.rate * 30 * 0.45 * (1 - commission) * o.count;
    let body = '';
    if (step === 1) body = `
      <h2 class="h-display">Tell us about your caravan</h2>
      <label class="field"><span>I am</span><div class="chips">${['Individual owner', 'Fleet operator'].map(x => chip(x, o.iam === x, `data-onb="iam" data-val="${x}"`)).join('')}</div></label>
      <label class="field"><span>Caravan type (pick all that fit)</span><div class="chips">${['Campervan', 'Trailer', 'Motorhome', 'Luxury', 'Budget'].map(x => chip(x, o.types.includes(x), `data-onb-multi="types" data-val="${x}"`)).join('')}</div></label>
      <label class="field"><span>Sleeps</span><div class="chips">${['2', '3', '4', '6+'].map(x => chip(x, o.sleeps === x, `data-onb="sleeps" data-val="${x}"`)).join('')}</div></label>
      <div class="stepper"><div><b>How many caravans</b><small>${o.iam === 'Fleet operator' ? 'Across your fleet' : 'You own'}</small></div><button class="icon-btn" data-count="-1" aria-label="Fewer">${I('minus', 18)}</button><b class="count">${o.count}</b><button class="icon-btn" data-count="1" aria-label="More">${I('plus', 18)}</button></div>`;
    if (step === 2) body = `
      <h2 class="h-display">How can guests use it?</h2>
      <div class="options">${[['Self drive', 'Guests pick up and drive. We verify licences.', 'key'], ['I deliver it to the park', 'You or our crew tow it and set it up.', 'truck']].map(([k, s, ic]) => `<button class="opt sel${o.use.includes(k) ? ' on' : ''}" data-onb-multi="use" data-val="${k}">${I(ic, 22)}<div><b>${k}</b><small>${s}</small></div><span class="check-box">${o.use.includes(k) ? I('check', 14) : ''}</span></button>`).join('')}</div>
      <label class="field"><span>Expected daily rate</span><div class="rate"><b>${inr(o.rate)}</b><input type="range" min="2500" max="20000" step="250" value="${o.rate}" data-rate aria-label="Daily rate"></div></label>
      <div class="estimate"><small class="eyebrow">You could earn</small><b>${inr(est)}</b><small>a month at 45% occupancy, after ${Math.round(commission * 100)}% Tribe commission (${byId(D.plans, st.plan).name}).</small></div>`;
    if (step === 3) body = `
      <h2 class="h-display">Photos & papers</h2>
      <p class="muted">Guests book what they can see. Six photos or more works best.</p>
      <div class="photos">${Array.from({ length: 6 }, (_, i) => i < o.photos ? `<div class="ph">${S(['mountain', 'desert', 'coast', 'forest', 'salt', 'mountain'][i], 'ph' + i, { vehicle: i % 2 ? 'campervan' : 'motorhome', h: 120 })}</div>` : `<button class="ph add" data-action="photo">${I('camera', 22)}<small>Add</small></button>`).join('')}</div>
      <h3 class="h-sec">Documents</h3>
      <div class="options">${[['RC', 'Registration certificate'], ['Insurance', 'Commercial or rental cover'], ['PUC', 'Pollution certificate'], ['Permit', 'Tourist or all-India permit, if any']].map(([k, s]) => `<button class="opt sel${o.docs[k] ? ' on' : ''}" data-doc="${k}">${I('doc', 22)}<div><b>${k}</b><small>${o.docs[k] ? 'Uploaded' : s}</small></div><span class="check-box">${o.docs[k] ? I('check', 14) : ''}</span></button>`).join('')}</div>`;
    return { html: `${bar('List your caravan', true)}
      <div class="pad">${steps(step, 3)}${body}</div>
      <div class="cta-bar"><button class="btn ghost" ${step > 1 ? `data-go="p/caravan/${step - 1}"` : 'data-back'}>Back</button>
        <button class="btn primary" data-go="${step < 3 ? 'p/caravan/' + (step + 1) : 'p/submitted'}">${step < 3 ? 'Next' : 'Submit for review'}</button></div>` };
  };

  Pp.land = step => {
    const o = st.onb; step = +step || 1; o.role = 'land';
    let body = '';
    if (step === 1) body = `
      <h2 class="h-display">What kind of place is it?</h2>
      <div class="chips">${['Established caravan park', 'Private land', 'Resort / campsite', 'Farm', 'Government / forest site', 'Open campsite'].map(x => chip(x, o.place === x, `data-onb="place" data-val="${x}"`)).join('')}</div>
      <label class="field"><span>Location (village, district, state)</span><input type="text" placeholder="e.g. Bir, Kangra, Himachal Pradesh" value="${esc(o.loc)}" data-onb-text="loc"></label>
      <label class="field"><span>Land size</span><input type="text" placeholder="e.g. 2 bigha / half an acre" value="${esc(o.size)}" data-onb-text="size"></label>
      <button class="btn secondary block">${I('pin', 18)} Drop a pin on Google Maps</button>`;
    if (step === 2) body = `
      <h2 class="h-display">What you have now</h2>
      <p class="muted">Be honest: guests filter by these, and we check on the site visit. Missing something? We can help you add it.</p>
      <div class="amen-grid pick">${Object.keys(D.amenityIcon).map(a => `<button class="${o.have.includes(a) ? 'on' : ''}" data-onb-multi="have" data-val="${a}">${I(D.amenityIcon[a], 22)}<span>${a === 'Road access for big vehicles' ? 'Big-vehicle access' : a}</span></button>`).join('')}</div>
      <div class="stepper"><div><b>Caravan spots you can host</b><small>Level pitches, about 8 × 4 m each</small></div><button class="icon-btn" data-spots="-1" aria-label="Fewer">${I('minus', 18)}</button><b class="count">${o.spots}</b><button class="icon-btn" data-spots="1" aria-label="More">${I('plus', 18)}</button></div>`;
    if (step === 3) {
      const missing = ['Power hookup', 'Fresh water', 'Toilets', 'Waste disposal'].filter(a => !o.have.includes(a));
      body = `
      <h2 class="h-display">Photos & next step</h2>
      <div class="photos">${Array.from({ length: 6 }, (_, i) => i < o.photos ? `<div class="ph">${S(['forest', 'mountain', 'forest', 'salt', 'desert', 'coast'][i], 'lp' + i, { h: 120 })}</div>` : `<button class="ph add" data-action="photo">${I('camera', 22)}<small>Add</small></button>`).join('')}</div>
      <div class="estimate"><small class="eyebrow">Park readiness</small><b>${4 - missing.length} / 4 basics</b><small>${missing.length ? 'Missing: ' + missing.join(', ') + '. Our team can quote a hookup kit on the site visit.' : 'All four basics in place. You can go live after one site visit.'}</small></div>
      <div class="note">${I('compass', 18)}<p>We visit every new park before it goes live. That's how guests know the ground is level and the hookups work.</p></div>`;
    }
    return { html: `${bar('Open your gates', true)}
      <div class="pad">${steps(step, 3)}${body}</div>
      <div class="cta-bar"><button class="btn ghost" ${step > 1 ? `data-go="p/land/${step - 1}"` : 'data-back'}>Back</button>
        <button class="btn primary" data-go="${step < 3 ? 'p/land/' + (step + 1) : 'p/submitted'}">${step < 3 ? 'Next' : 'Request site visit'}</button></div>` };
  };

  Pp.submitted = () => {
    const land = st.onb.role === 'land';
    const stages = land ? ['New', 'Contacted', 'Site visit', 'Live'] : ['New', 'Contacted', 'Onboarding', 'Live'];
    return { html: `
      <div class="confirm">
        <div class="stamp">${I('check', 40)}</div>
        <p class="eyebrow">${land ? 'Site visit requested' : 'Submitted for review'}</p>
        <h2 class="h-display">${land ? 'We\'ll come and see your place.' : 'Your caravan is in the queue.'}</h2>
        <p class="muted">Someone from the tribe will call or WhatsApp you within 48 hours.</p>
        <ol class="status">${stages.map((s, i) => `<li class="${i === 0 ? 'on' : ''}"><span></span>${s}</li>`).join('')}</ol>
        <button class="btn primary block" data-action="partner-home">Go to my dashboard</button>
      </div>` };
  };

  Pp.home = () => {
    const pend = st.requests.filter(r => r.status === 'pending');
    const acc = st.requests.filter(r => r.status === 'accepted');
    const max = Math.max(...D.partner.earnings);
    const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
    return { nav: 'home', html: `
      <div class="p-head">
        <div class="row between"><div><p class="eyebrow light">Tribe Partner</p><h2 class="h-display light">Hi, Tenzin</h2></div>${TCT.logo(30, true)}</div>
        <div class="kpis">
          <div><small>November earnings</small><b>${inr(D.partner.earnings[5] * 1000)}</b><small class="up">↑ 50% on Oct</small></div>
          <div><small>Occupancy</small><b>72%</b><small>Spiti Nomad</small></div>
        </div>
        <svg class="bars" viewBox="0 0 300 90" role="img" aria-label="Monthly earnings June to November">${D.partner.earnings.map((v, i) => `<rect x="${i * 50 + 10}" y="${70 - (v / max) * 60}" width="30" height="${(v / max) * 60}" rx="2" class="${i === 5 ? 'hi' : ''}"/><text x="${i * 50 + 25}" y="86">${months[i]}</text>`).join('')}</svg>
      </div>
      <div class="pad">
        ${pend.length ? `<div class="alert" data-go="p/requests">${I('inbox', 20)}<div><b>${pend.length} booking request${pend.length > 1 ? 's' : ''}</b><small>Reply within 24 h to keep your response rate</small></div>${I('chevron', 18)}</div>` : ''}
        <h3 class="h-sec">Next check-in</h3>
        ${acc.length ? acc.map(r => `<div class="trip"><div class="mini-art">${S('mountain', r.id, { vehicle: 'motorhome', h: 120 })}</div><div><small class="eyebrow">${r.from} · ${r.mode}</small><b>${r.guest}</b><small>${r.nights} nights · payout ${inr(r.payout)}</small></div></div>`).join('') : '<p class="muted">Nothing confirmed yet.</p>'}
        <h3 class="h-sec">Today</h3>
        <ul class="ticks plain"><li>${I('doc', 16)}Insurance for Tribe Trailer T2 is pending</li><li>${I('rupee', 16)}Next payout of ${inr(24225)} on 9 Dec</li><li>${I('star', 16)}Rated 4.9 by 38 guests</li></ul>
      </div>` };
  };

  Pp.requests = () => ({ nav: 'requests', html: `${bar('Requests')}
    <div class="pad">${st.requests.map(r => { const c = byId(D.caravans, r.listing); return `
      <article class="req ${r.status}">
        <div class="row between"><small class="eyebrow">${r.id} · ${c.name}</small><span class="pill ${r.status}">${r.status === 'pending' ? 'Waiting for you' : r.status === 'accepted' ? 'Confirmed' : 'Declined'}</span></div>
        <div class="host"><span class="avatar">${r.guest.split(' ').map(w => w[0]).join('')}</span><div><b>${r.guest}</b><small>${r.guests} guests · ${r.verified ? 'Licence + ID verified' : 'Not verified'}</small></div></div>
        <p class="meta">${I('trips', 15)} ${r.from} → ${r.to} · ${r.nights} nights<br>${I(r.mode === 'Self drive' ? 'key' : 'truck', 15)} ${r.mode}</p>
        <div class="row between"><span class="muted">Your payout</span><b class="price">${inr(r.payout)}</b></div>
        ${r.status === 'pending' ? `<div class="row gap"><button class="btn secondary" data-req="${r.id}" data-to="declined">Decline</button><button class="btn primary grow" data-req="${r.id}" data-to="accepted">Accept</button></div>` : ''}
      </article>`; }).join('')}
      <p class="fine center">Payout shown after ${byId(D.plans, 'basic').commission}% commission on Tribe Basic.</p>
    </div>` });

  Pp.listings = () => ({ nav: 'listings', html: `${bar('My listings', false, `<button class="icon-btn" data-go="p/role" aria-label="Add listing">${I('plus', 22)}</button>`)}
    <div class="pad">${D.partner.listings.map(l => { const c = byId(D.caravans, l.id); return `
      <article class="card listing">
        <div class="card-media short">${P(c.scene, c.id, { vehicle: c.body, h: 160 })}<span class="badge ${l.status === 'Live' ? 'olive' : ''}">${l.status}</span></div>
        <div class="card-body">
          <h3>${c.name}</h3><p class="meta">${c.type} · ${inr(c.rate)} / night</p>
          ${l.status === 'Live' ? `<div class="occ"><span style="width:${l.occupancy}%"></span></div><small class="muted">${l.occupancy}% booked over the next 30 days</small>
          <div class="mini-cal">${Array.from({ length: 14 }, (_, i) => `<span class="${[0, 1, 2, 6, 7, 8, 9, 10].includes(i) ? 'b' : ''}">${i + 1}</span>`).join('')}</div>` : `<ol class="status small">${['New', 'Contacted', 'Onboarding', 'Live'].map((s, i) => `<li class="${i <= 2 ? 'on' : ''}"><span></span>${s}</li>`).join('')}</ol><small class="muted">Waiting on: insurance document</small>`}
        </div>
      </article>`; }).join('')}
    </div>` });

  Pp.plans = () => ({ nav: 'plans', html: `${bar('Plans')}
    <div class="pad">
      <p class="muted">Every plan includes bookings, payouts and guest checks. Pay a subscription to keep more of each booking.</p>
      ${D.plans.map(p => `
        <article class="plan${st.plan === p.id ? ' on' : ''}${p.best ? ' best' : ''}">
          ${p.best ? '<span class="badge olive">Most hosts pick this</span>' : ''}
          <div class="row between"><h3>${p.name}</h3><b class="price">${p.price ? inr(p.price) + '<small> / month</small>' : 'Free'}</b></div>
          <p class="commission"><b>${p.commission}%</b> commission per booking</p>
          <ul class="ticks">${p.points.map(x => `<li>${I('check', 16)}${x}</li>`).join('')}</ul>
          <button class="btn ${st.plan === p.id ? 'secondary' : 'primary'} block" data-plan="${p.id}">${st.plan === p.id ? 'Current plan' : 'Choose ' + p.name}</button>
        </article>`).join('')}
      <p class="fine center">On ${inr(60000)} of monthly bookings, Tribe Pro saves ${inr(60000 * 0.07 - 1499)} over Basic.</p>
    </div>` });

  // ---------- routing ----------
  const ROUTES = {
    't/welcome': T.welcome, 't/login': T.login, 't/explore': T.explore, 't/map': T.map, 't/caravan': T.caravan, 't/park': T.park, 't/route': T.route,
    't/book': T.book, 't/checkout': T.checkout, 't/confirmed': T.confirmed, 't/trips': T.trips, 't/me': T.me, 't/profile': T.me,
    't/compare': T.compare, 't/view': T.view, 't/builder': T.builder, 't/review': T.review, 't/support': T.support, 't/community': T.community, 't/quiz': T.quiz,
    'p/role': Pp.role, 'p/caravan': Pp.caravan, 'p/land': Pp.land, 'p/submitted': Pp.submitted, 'p/home': Pp.home, 'p/requests': Pp.requests, 'p/listings': Pp.listings, 'p/plans': Pp.plans
  };
  const NAV = {
    t: [['explore', 'Explore', 'compass', 't/explore'], ['map', 'Map', 'map', 't/map'], ['trips', 'Trips', 'trips', 't/trips'], ['me', 'Me', 'user', 't/me']],
    p: [['home', 'Home', 'home', 'p/home'], ['requests', 'Requests', 'inbox', 'p/requests'], ['listings', 'Listings', 'list', 'p/listings'], ['plans', 'Plans', 'tag', 'p/plans']]
  };
  let lastKey = '', spinRaf = 0;

  function render() {
    const h = fromHash(location.hash);
    const parts = h.split('/');
    const key = parts[0] + '/' + parts[1];
    const fn = ROUTES[key] || T.welcome;
    const app = parts[0] === 'p' ? 'p' : 't';
    if (key !== 't/view' && st.spinning) { st.spinning = false; cancelAnimationFrame(spinRaf); }
    if (key !== lastKey && st.overlay !== 'sos') st.overlay = '';
    const out = fn(parts[2]);
    const screen = $('#screen');
    const keepScroll = key === lastKey;
    const y = screen.scrollTop;
    screen.innerHTML = out.html + (isWeb() ? siteFooter(app) : '');
    if (key !== lastKey) { screen.classList.remove('entering'); void screen.offsetWidth; screen.classList.add('entering'); clearTimeout(render.t); render.t = setTimeout(() => screen.classList.remove('entering'), 420); }
    screen.classList.toggle('has-cta', !!$('.cta-bar', screen));
    screen.classList.toggle('has-nav', !!out.nav);
    $('#tabbar').innerHTML = out.nav ? NAV[app].map(([k, l, ic, to]) => `<button data-go="${to}" class="${out.nav === k ? 'on' : ''}" aria-current="${out.nav === k ? 'page' : 'false'}">${I(ic, 22)}<span>${l}</span></button>`).join('') : '';
    $('#tabbar').hidden = !out.nav;
    renderTopnav(app, key);
    screen.querySelectorAll('img.ph').forEach(im => { if (im.complete && im.naturalWidth) im.classList.add('in'); });
    screen.scrollTop = keepScroll ? y : 0;
    $('.device').classList.toggle('scrolled', screen.scrollTop > 8);
    lastKey = key;
    $('.device').classList.toggle('dark-top', key === 'p/home' || key === 't/me');
    document.body.dataset.app = app;
    // compare dock above the tab bar
    const dock = $('#dock');
    const showDock = key === 't/explore' && st.tab === 'caravans' && st.compare.length > 0;
    dock.hidden = !showDock;
    dock.innerHTML = showDock ? `<span>${st.compare.length} of 3 to compare</span><button class="btn ghost" data-cmp-clear>Clear</button><button class="btn primary" data-go="t/compare">${I('compare', 18)} Compare</button>` : '';
    // overlays: filters sheet, SOS, first-run tour
    const ov = $('#overlay');
    let tour = null;
    if (key === 't/explore' && st.tour > 0) tour = tourOverlay();
    ov.innerHTML = st.overlay === 'filters' ? filtersSheet() : st.overlay === 'sos' ? sosSheet() : tour ? tour.html : '';
    ov.hidden = !ov.innerHTML;
    ov.className = 'overlay' + (tour && !st.overlay ? ' tour' : '');
    if (tour && !st.overlay) placeTour(tour.sel);
    if (key === 't/view') bindStage();
    if (key === 't/support' && st.supTab === 'chat') { const c = $('.chat'); if (c) c.scrollIntoView({ block: 'end' }); }
    // showcase panel state
    document.querySelectorAll('[data-jump]').forEach(a => a.classList.toggle('on', a.dataset.jump === h || (a.dataset.jump.split('/').slice(0, 2).join('/') === key && !a.dataset.exact)));
    document.querySelectorAll('[data-app-switch]').forEach(b => b.setAttribute('aria-pressed', b.dataset.appSwitch === app));
    if (st.toast) { toast(st.toast); st.toast = ''; }
  }

  // ---------- browser (web) layout: top navigation ----------
  const isWeb = () => document.body.classList.contains('web') && innerWidth > 900;
  function renderTopnav(app, key) {
    const nav = $('#topnav'); if (!nav) return;
    const links = app === 'p'
      ? [['Home', 'p/home', ['p/home']], ['Requests', 'p/requests', ['p/requests']], ['Listings', 'p/listings', ['p/listings', 'p/caravan', 'p/land', 'p/role', 'p/submitted']], ['Plans', 'p/plans', ['p/plans']]]
      : [['Explore', 't/explore', ['t/explore', 't/caravan', 't/park', 't/route', 't/compare', 't/view', 't/quiz']], ['Map', 't/map', ['t/map']], ['Route builder', 't/builder', ['t/builder']], ['Trips', 't/trips', ['t/trips', 't/review', 't/book', 't/checkout', 't/confirmed']]];
    nav.innerHTML = `<div class="topnav-in">
      <button class="topnav-logo" data-go="${app === 'p' ? 'p/home' : 't/explore'}" aria-label="The Caravan Tribe home">${TCT.logo(34)}${app === 'p' ? '<span class="pill">Partner</span>' : ''}</button>
      <span class="topnav-by" aria-label="A Raw Expeditions company">by <img src="${RAW_LOGO}" alt="Raw Expeditions" width="54" height="28"></span>
      <nav class="topnav-links" aria-label="Main">${links.map(([l, to, ks]) => `<button data-go="${to}" class="${ks.includes(key) ? 'on' : ''}" aria-current="${ks.includes(key) ? 'page' : 'false'}">${l}</button>`).join('')}</nav>
      <div class="topnav-right">
        ${app === 'p' ? `<button class="btn ghost" data-go="t/explore">Switch to travelling</button>` : `<button class="btn ghost" data-go="p/role">List your caravan or land</button><button class="icon-btn" data-go="t/support" aria-label="Help and support">${I('help', 22)}</button>`}
        <button class="icon-btn" data-view="phone" aria-label="Switch to phone preview" title="Phone preview">${I('device', 20)}</button>
        ${app === 't' ? (st.signedIn ? `<button class="topnav-me${key === 't/me' ? ' on' : ''}" data-go="t/me" aria-label="Your dashboard"><span class="avatar sm">AK</span></button>` : `<button class="btn primary" data-go="t/login">Sign in</button>`) : `<span class="avatar sm">TN</span>`}
      </div></div>`;
  }

  function siteFooter(app) {
    const col = (t, items) => `<div class="sf-col"><b>${t}</b>${items.map(([l, to]) => `<button data-go="${to}">${l}</button>`).join('')}</div>`;
    return `<footer class="site-foot"><div class="sf-in">
      <div class="sf-brand">${TCT.logo(32)}<p>Pull over somewhere wild. Caravans, padavs and self-drive routes across India.</p>${TCT.seal('THE TRIBE', 76, { bottom: 'EST. IN BIR' })}</div>
      ${col('Travel', [['Explore caravans', 't/explore'], ['Padavs map', 't/map'], ['Route builder', 't/builder'], ['Find my caravan', 't/quiz']])}
      ${col('Host', [['List your caravan', 'p/caravan/1'], ['Open your gates', 'p/land/1'], ['Partner plans', 'p/plans']])}
      ${col('Help', [['Support & SOS', 't/support'], ['Tribe Circle', 't/community'], ['Play the intro', 't/me']])}
      <div class="sf-company"><img src="${RAW_LOGO}" alt="Raw Expeditions" width="120" height="62">
        <p><b>The Caravan Tribe is a Raw Expeditions company.</b><br>Raw Expeditions Pvt. Ltd. · WeWork Enam Sambhav, C-20, G Block, BKC, Bandra East, Mumbai 400051<br>Base: Bir, Himachal Pradesh · wishwas@rawexpeditions.com</p></div>
      <p class="sf-legal">© 2026 Raw Expeditions Pvt. Ltd. Listings and prices shown are samples. Sample photos are from Unsplash and credited on each image; they will be replaced by our own photography.</p>
    </div></footer>`;
  }

  // ---------- opening intro (the caravan sting) ----------
  function showIntro(force) {
    const sp = $('#splash'), v = $('#splash-video');
    if (!sp || !v) return;
    let seen = false; try { seen = sessionStorage.getItem('tct-intro') === '1'; } catch (e) { }
    if (seen && !force) return;
    try { sessionStorage.setItem('tct-intro', '1'); } catch (e) { }
    const dev = $('.device'), land = dev.clientWidth > dev.clientHeight;
    const base = 'assets/video/intro_' + (land ? '16x9' : '9x16');
    v.poster = base + '.jpg'; v.src = base + '.mp4'; v.muted = true;
    const btn = sp.querySelector('[data-splash="sound"]'); btn.textContent = 'Sound on'; btn.setAttribute('aria-label', 'Turn sound on');
    sp.hidden = false; sp.classList.remove('out'); sp.classList.toggle('land', land);
    const bar = sp.querySelector('.splash-bar span'); bar.style.width = '0%';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    clearTimeout(showIntro.t);
    if (reduce) { showIntro.t = setTimeout(hideIntro, 1800); return; }
    v.ontimeupdate = () => { if (v.duration) bar.style.width = (v.currentTime / v.duration * 100).toFixed(1) + '%'; };
    v.onended = () => { showIntro.t = setTimeout(hideIntro, 500); };
    v.onerror = () => { showIntro.t = setTimeout(hideIntro, 1500); };
    const pr = v.play(); if (pr && pr.catch) pr.catch(() => { showIntro.t = setTimeout(hideIntro, 2000); });
    showIntro.t = setTimeout(hideIntro, 11000); // safety net
    v.onplaying = () => { clearTimeout(showIntro.t); showIntro.t = setTimeout(hideIntro, 11000); };
  }
  function hideIntro() {
    const sp = $('#splash'), v = $('#splash-video'); if (!sp || sp.hidden) return;
    clearTimeout(showIntro.t); sp.classList.add('out');
    setTimeout(() => { sp.hidden = true; try { v.pause(); } catch (e) { } }, 450);
  }

  function placeTour(sel) {
    const target = $(sel, $('#screen')), dev = $('.device'), ring = $('[data-ring]'), card = $('[data-tour-card]');
    if (!target || !ring) return;
    target.scrollIntoView({ block: 'center' });
    const r = target.getBoundingClientRect(), d = dev.getBoundingClientRect();
    const sc = d.width / dev.offsetWidth || 1; // the device may be scaled on short screens
    const top = (r.top - d.top) / sc, left = (r.left - d.left) / sc, w = r.width / sc, hh = r.height / sc;
    Object.assign(ring.style, { top: top - 6 + 'px', left: left - 6 + 'px', width: w + 12 + 'px', height: hh + 12 + 'px' });
    const below = top + hh + 200 < dev.offsetHeight;
    card.style.top = (below ? top + hh + 18 : Math.max(60, top - 200)) + 'px';
    if (isWeb()) { card.style.left = Math.max(24, Math.min(left, dev.offsetWidth - 404)) + 'px'; } else { card.style.left = ''; }
  }

  function bindStage() {
    const stage = $('[data-stage]'), box = $('[data-box]');
    if (!stage || !box) return;
    const set = () => { box.style.transform = `rotateX(-14deg) rotateY(${st.view.rot}deg)`; };
    let x0 = null;
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; stage.setPointerCapture(e.pointerId); if (st.spinning) { st.spinning = false; cancelAnimationFrame(spinRaf); } });
    stage.addEventListener('pointermove', e => { if (x0 == null) return; st.view.rot += (e.clientX - x0) * 0.6; x0 = e.clientX; set(); });
    const end = () => { x0 = null; save(); };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    if (st.spinning) { const tick = () => { st.view.rot += 0.6; set(); spinRaf = requestAnimationFrame(tick); }; cancelAnimationFrame(spinRaf); spinRaf = requestAnimationFrame(tick); }
  }

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function say(text) {
    st.chat.push({ me: true, text });
    if (/person|human|agent/i.test(text)) st.chat.push({ text: 'Connecting you to the Tribe desk. Average reply time is 4 minutes. (Demo)', q: [] });
    else if (/open my trips/i.test(text)) { save(); go('t/trips'); return; }
    else if (/parks with power|pet-friendly/i.test(text)) { st.tab = 'parks'; st.f.amen = [/power/i.test(text) ? 'Power hookup' : 'Pet friendly']; save(); go('t/explore'); return; }
    else if (/open sos/i.test(text)) { st.overlay = 'sos'; }
    else { const r = botReply(text); st.chat.push({ text: r.a, q: r.q }); }
    save(); render();
  }

  // ---------- events ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('button, [data-go], [data-jump], [data-close]');
    if (!el) return;
    const d = el.dataset;
    if (d.view) { try { localStorage.setItem('tct-view', d.view); } catch (err) { } document.body.classList.toggle('web', d.view === 'web'); document.body.classList.toggle('phone-view', d.view === 'phone'); render(); return; }
    if (d.splash === 'skip') { hideIntro(); return; }
    if (d.splash === 'sound') { const v = $('#splash-video'); v.muted = !v.muted; if (!v.muted) { v.play(); } el.textContent = v.muted ? 'Sound on' : 'Sound off'; el.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off'); return; }
    if ('close' in d) { if ('sosReset' in d) st.sosSent = false; st.overlay = ''; save(); render(); return; }
    if (d.save) { e.stopPropagation(); st.saved[d.save] = !st.saved[d.save]; save(); toast(st.saved[d.save] ? 'Saved to your list' : 'Removed from saved'); render(); return; }
    if (d.cmp) {
      e.stopPropagation();
      const i = st.compare.indexOf(d.cmp);
      if (i >= 0) st.compare.splice(i, 1); else if (st.compare.length >= 3) { toast('You can compare up to three caravans'); return; } else st.compare.push(d.cmp);
      save(); render(); return;
    }
    if ('cmpClear' in d) { st.compare = []; save(); render(); return; }
    if (d.jump) { e.preventDefault(); go(d.jump); return; }
    if (d.appSwitch) { go(d.appSwitch === 'p' ? 'p/home' : 't/explore'); return; }
    if ('back' in d) { history.length > 1 ? history.back() : go('t/explore'); return; }
    if (d.overlay) { st.overlay = d.overlay; render(); return; }
    if (d.toast) { toast(d.toast); return; }
    if (d.tour) { if (d.tour === 'next' && st.tour < tourOverlay().last) st.tour++; else { st.tour = 0; st.toured = true; } save(); render(); return; }
    if (d.tab) { st.tab = d.tab; save(); render(); return; }
    // filters
    if (d.f) { st.f[d.f] = d.f === 'rating' ? +d.val : d.val; save(); render(); return; }
    if (d.fToggle) { st.f[d.fToggle] = !st.f[d.fToggle]; save(); render(); return; }
    if (d.fSleeps) { st.f.sleeps = Math.max(1, Math.min(8, st.f.sleeps + +d.fSleeps)); save(); render(); return; }
    if (d.fAmen) { const i = st.f.amen.indexOf(d.fAmen); i < 0 ? st.f.amen.push(d.fAmen) : st.f.amen.splice(i, 1); save(); render(); return; }
    if ('fClear' in d) { st.f = fresh().f; st.q = ''; save(); render(); return; }
    // 360 view
    if (d.vtab) { st.view.tab = d.vtab; if (d.vtab === 'in') { st.spinning = false; cancelAnimationFrame(spinRaf); } save(); render(); return; }
    if (d.rot) { st.view.rot += +d.rot; const box = $('[data-box]'); if (box) { box.style.transition = 'transform .4s'; box.style.transform = `rotateX(-14deg) rotateY(${st.view.rot}deg)`; setTimeout(() => box.style.transition = '', 420); } save(); return; }
    if (d.spot != null) { st.view.spot = +d.spot; save(); render(); return; }
    // route builder
    if (d.rfrom) { st.route.from = d.rfrom; save(); render(); return; }
    if (d.radd) { if (st.route.stops.length >= 8) { toast('Up to eight stops per route'); return; } st.route.stops.push([d.radd, 1]); save(); render(); return; }
    if (d.rdel != null) { st.route.stops.splice(+d.rdel, 1); save(); render(); return; }
    if (d.rn != null) { const s = st.route.stops[+d.rn]; s[1] = Math.max(1, Math.min(5, s[1] + +d.d)); save(); render(); return; }
    if (d.rmove != null) { const i = +d.rmove, j = i + +d.d, a = st.route.stops; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; save(); render(); return; }
    if (d.rcar) { st.route.caravan = d.rcar; save(); render(); return; }
    // reviews
    if (d.star) { st.draft.stars = +d.star; save(); render(); return; }
    if (d.like) { const a = st.draft.likes, i = a.indexOf(d.like); i < 0 ? a.push(d.like) : a.splice(i, 1); save(); render(); return; }
    // support
    if (d.stab) { st.supTab = d.stab; save(); render(); return; }
    if (d.quick) { say(d.quick); return; }
    if (d.day) {
      const n = +d.day, b = st.booking;
      if (!b.start || b.end || n <= b.start) { b.start = n; b.end = null; }
      else {
        const bk = b.kind === 'caravan' ? (byId(D.caravans, b.id).booked || []) : [];
        if (bk.some(x => x >= b.start && x < n)) { toast('Those dates include a booked night'); b.start = n; b.end = null; } else b.end = n;
      }
      save(); render(); return;
    }
    if (d.guests) { const b = st.booking; const max = b.kind === 'caravan' ? byId(D.caravans, b.id).sleeps : 6; b.guests = Math.min(max, Math.max(1, b.guests + +d.guests)); save(); render(); return; }
    if (d.mode) { st.booking.mode = d.mode; save(); render(); return; }
    if (d.pay) { st.booking.pay = d.pay; save(); render(); return; }
    if (d.upi) { st.booking.pay = 'UPI'; st.upi = d.upi; save(); render(); return; }
    if (d.cancel) { st.cancel = d.cancel; save(); render(); return; }
    if (d.addon) { const i = st.addons.indexOf(d.addon); i < 0 ? st.addons.push(d.addon) : st.addons.splice(i, 1); save(); render(); return; }
    if (d.qa != null) { st.quiz.a[st.quiz.step] = +d.qa; st.quiz.step++; save(); render(); return; }
    if (d.onb) { st.onb[d.onb] = d.val; save(); render(); return; }
    if (d.onbMulti) { const arr = st.onb[d.onbMulti]; const i = arr.indexOf(d.val); i < 0 ? arr.push(d.val) : arr.splice(i, 1); save(); render(); return; }
    if (d.count) { st.onb.count = Math.max(1, Math.min(50, st.onb.count + +d.count)); save(); render(); return; }
    if (d.spots) { st.onb.spots = Math.max(1, Math.min(60, st.onb.spots + +d.spots)); save(); render(); return; }
    if (d.doc) { st.onb.docs[d.doc] = !st.onb.docs[d.doc]; save(); render(); return; }
    if (d.req) { const r = st.requests.find(x => x.id === d.req); r.status = d.to; save(); toast(d.to === 'accepted' ? `Booking ${r.id} confirmed. ${r.guest.split(' ')[0]} has been notified.` : `Request ${r.id} declined`); render(); return; }
    if (d.plan) { st.plan = d.plan; save(); toast('You are now on ' + byId(D.plans, d.plan).name); render(); return; }
    if (d.action) return action(d.action, d);
    if (d.go) { go(d.go); }
  });

  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="link"][data-go]')) { e.preventDefault(); go(e.target.dataset.go); }
    if (e.key === 'Escape' && !$('#splash').hidden) { hideIntro(); return; }
    if (e.key === 'Escape' && st.overlay) { st.overlay = ''; render(); }
    if (lastKey === 't/view' && st.view.tab === 'out' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.matches('input, textarea')) { st.view.rot += e.key === 'ArrowLeft' ? -20 : 20; const box = $('[data-box]'); if (box) box.style.transform = `rotateX(-14deg) rotateY(${st.view.rot}deg)`; }
  });

  document.addEventListener('submit', e => {
    e.preventDefault();
    if ('chatForm' in e.target.dataset) { const i = $('[data-chat]'); const v = i.value.trim(); if (v) say(v); setTimeout(() => { const n = $('[data-chat]'); n && n.focus(); }, 0); }
    if ('askForm' in e.target.dataset) { const i = $('[data-ask]'); const v = i.value.trim(); if (v) { st.asked.unshift({ q: v, by: 'you', answers: 0, tag: 'New' }); save(); toast('Posted to the Tribe Circle'); render(); } }
  });

  const refocus = (sel, fn) => { const s = $('#screen').scrollTop; fn(); render(); $('#screen').scrollTop = s; const n = $(sel); if (n) { n.focus(); if (n.setSelectionRange && n.type !== 'range') { const l = n.value.length; n.setSelectionRange(l, l); } } };
  document.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (d.bind === 'phone') { st.phone = t.value; save(); }
    if (d.onbText) { st.onb[d.onbText] = t.value; save(); }
    if ('rate' in d) refocus('[data-rate]', () => { st.onb.rate = +t.value; save(); });
    if ('q' in d) refocus('[data-q]', () => { st.q = t.value; save(); });
    if ('fPrice' in d) { const sc = $('.sheet-scroll').scrollTop; st.f.price = +t.value; save(); render(); const ss = $('.sheet-scroll'); ss.scrollTop = sc; const n = $('[data-f-price]'); n && n.focus(); }
    if ('draft' in d) { st.draft.text = t.value; save(); }
    if ('feedback' in d) { st.feedback = t.value; save(); }
  });
  document.addEventListener('change', e => {
    if ('bindPark' in e.target.dataset) { st.booking.park = e.target.value; save(); render(); }
  });

  function action(a, d) {
    if (a === 'signin') { st.signedIn = true; if (!st.toured) st.tour = 1; save(); go('t/explore'); }
    if (a === 'book-caravan') {
      const c = byId(D.caravans, d.id), b = st.booking;
      Object.assign(b, { kind: 'caravan', id: d.id, guests: Math.min(b.guests, c.sleeps), mode: d.park ? 'Delivered to a park' : c.use[0], park: d.park || b.park, route: null });
      if ((c.booked || []).some(x => x >= b.start && x < (b.end || b.start + 1))) { const s = nextFree(c); let e = s; while (e < s + 4 && e <= 31 && !c.booked.includes(e)) e++; b.start = s; b.end = e; }
      save(); go('t/book');
    }
    if (a === 'book-park') { Object.assign(st.booking, { kind: 'park', id: d.id, guests: Math.min(st.booking.guests, 6), route: null }); save(); go('t/book'); }
    if (a === 'book-route') {
      const r = st.route, c = byId(D.caravans, r.caravan), n = r.stops.reduce((x, s) => x + s[1], 0), b = st.booking;
      let s0 = 12; const free = s => { for (let d2 = s; d2 < s + n; d2++) if (d2 > 31 || (c.booked || []).includes(d2)) return false; return true; };
      while (s0 < 31 && !free(s0)) s0++; if (!free(s0)) { s0 = 1; while (s0 < 31 && !free(s0)) s0++; }
      Object.assign(b, { kind: 'caravan', id: c.id, mode: c.use.includes('Self drive') ? 'Self drive' : c.use[0], start: s0, end: Math.min(31, s0 + n), guests: Math.min(b.guests, c.sleeps), route: r.stops.map(x => x.slice()) });
      save(); go('t/book');
    }
    if (a === 'pay') {
      const b = st.booking, q = quote(b, { checkout: true });
      const ref = 'TCT-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      st.trips.unshift({ ref, kind: b.kind, id: b.id, start: b.start + ' Dec', end: b.end + ' Dec', nights: q.n, total: q.total, paid: b.pay === 'Pay at pickup' ? q.total * 0.2 : q.total });
      st.points += Math.floor(q.total / 100);
      save(); go('t/confirmed');
    }
    if (a === 'submit-review') {
      const t = st.trips.find(x => x.ref === st.draft.ref); const it = t.kind === 'caravan' ? byId(D.caravans, t.id) : byId(D.parks, t.id);
      st.myReviews = st.myReviews.filter(r => r.ref !== t.ref);
      st.myReviews.unshift({ ref: t.ref, id: t.id, name: it.name, stars: st.draft.stars, likes: st.draft.likes.slice(), text: st.draft.text.trim(), date: '29 Nov 2026' });
      st.points += 100; st.draft = { ref: '' }; st.toast = 'Review posted. +100 Tribe points'; save(); go('t/me');
    }
    if (a === 'spin') { st.spinning = !st.spinning; if (!st.spinning) cancelAnimationFrame(spinRaf); render(); }
    if (a === 'ticket') { const v = ($('[data-ticket]') || {}).value || ''; if (!v.trim()) { toast('Add a few words about what happened'); return; } st.ticket = 'HD-' + (4100 + Math.floor(Math.random() * 800)); save(); render(); toast('Ticket ' + st.ticket + ' sent'); }
    if (a === 'sos-send') { st.sosSent = true; render(); }
    if (a === 'feedback') { if (!st.feedback.trim()) { toast('Write a suggestion first'); return; } st.feedback = ''; save(); render(); toast('Thanks! Sent to the Tribe team.'); }
    if (a === 'role') { st.onb.role = d.role; st.onb.photos = 0; save(); go('p/' + d.role + '/1'); }
    if (a === 'photo') { st.onb.photos = Math.min(6, st.onb.photos + 1); save(); render(); }
    if (a === 'partner-home') { st.partnerIn = true; save(); go('p/home'); }
    if (a === 'intro') { showIntro(true); return; }
    if (a === 'quiz-again') { st.quiz = { step: 0, a: [] }; save(); render(); }
    if (a === 'theme') { const cur = document.documentElement.dataset.theme; const n = cur === 'night' ? 'stars' : cur === 'stars' ? 'day' : 'night'; document.documentElement.dataset.theme = n; try { localStorage.setItem('tct-theme', n); } catch (e) { } render(); }
    if (a === 'reset') { st = fresh(); save(); toast('Demo reset'); go('t/welcome'); }
  }

  $('#screen').addEventListener('scroll', e => $('.device').classList.toggle('scrolled', e.target.scrollTop > 8), { passive: true });
  try { let th = localStorage.getItem('tct-theme'); if (th === 'kraft') th = 'day'; if (th) document.documentElement.dataset.theme = th; } catch (e) { }
  document.addEventListener('load', e => { if (e.target.classList && e.target.classList.contains('ph')) e.target.classList.add('in'); }, true);
  document.addEventListener('error', e => { const t = e.target; if (t.classList && t.classList.contains('ph')) { const c = t.parentNode && t.parentNode.querySelector('.ph-credit'); if (c) c.remove(); t.remove(); } }, true);
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', () => { clearTimeout(render.rz); render.rz = setTimeout(render, 150); });
  render();
  showIntro(false);
})();
