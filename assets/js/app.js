/* The Caravan Tribe — showcase app. Plain JS, hash routes, no build step. */
(function () {
  const D = TCT.data, I = TCT.icon, S = TCT.scene;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const byId = (list, id) => list.find(x => x.id === id);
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
    plan: 'basic', phone: '98765 43210', signedIn: false, partnerIn: false, toast: ''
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

  function quote(b) {
    const n = nights(b) || 1;
    const lines = [];
    if (b.kind === 'caravan') {
      const c = byId(D.caravans, b.id);
      lines.push([`${c.name} · ${n} night${n > 1 ? 's' : ''} × ${inr(c.rate)}`, c.rate * n]);
      if (b.mode === 'Delivered to a park') {
        const p = byId(D.parks, b.park);
        lines.push([`${p.name} pitch · ${n} × ${inr(p.rate)}`, p.rate * n]);
        lines.push(['Delivery, setup and hookup', D.fees.delivery]);
      }
    } else {
      const p = byId(D.parks, b.id);
      lines.push([`${p.name} pitch · ${n} night${n > 1 ? 's' : ''} × ${inr(p.rate)}`, p.rate * n]);
    }
    const sub = lines.reduce((a, l) => a + l[1], 0);
    const fee = sub * D.fees.service, gst = fee * D.fees.gst;
    lines.push(['Tribe service fee (7%)', fee]);
    lines.push(['GST on service fee (18%)', gst]);
    return { lines, total: sub + fee + gst, n };
  }

  // ---------- cards ----------
  const caravanCard = c => `
    <article class="card" data-go="t/caravan/${c.id}" tabindex="0" role="link" aria-label="${esc(c.name)}">
      <div class="card-media">${S(c.scene, c.id, { vehicle: c.body, h: 220, label: c.name })}
        <span class="badge">${c.type}</span>
        <button class="save${st.saved[c.id] ? ' on' : ''}" data-save="${c.id}" aria-label="Save">${I('heart', 18)}</button></div>
      <div class="card-body">
        <div class="row between"><p class="eyebrow">${c.base.split(',')[0]}</p>${stars(c.rating, c.reviews)}</div>
        <h3>${c.name}</h3>
        <p class="meta">${I('bed', 15)} Sleeps ${c.sleeps} · ${c.use.join(' or ')}</p>
        <p class="price">${inr(c.rate)} <small>/ night</small></p>
      </div>
    </article>`;
  const parkCard = p => `
    <article class="card" data-go="t/park/${p.id}" tabindex="0" role="link" aria-label="${esc(p.name)}">
      <div class="card-media">${S(p.scene, p.id, { h: 220, label: p.name })}<span class="badge">${p.kind}</span>
        <span class="spots">${p.free} of ${p.spots} pitches free</span></div>
      <div class="card-body">
        <div class="row between"><p class="eyebrow">${p.place.split(',').slice(-1)[0].trim()}</p>${stars(p.rating, p.reviews)}</div>
        <h3>${p.name}</h3>
        <p class="amen-row">${p.amenities.slice(0, 6).map(a => `<span title="${a}">${I(D.amenityIcon[a], 16)}</span>`).join('')}${p.amenities.length > 6 ? `<span class="muted">+${p.amenities.length - 6}</span>` : ''}</p>
        <p class="price">${inr(p.rate)} <small>/ pitch / night</small></p>
      </div>
    </article>`;
  const routeCard = r => `
    <article class="card card-wide" data-go="t/route/${r.id}" tabindex="0" role="link" aria-label="${esc(r.name)}">
      <div class="card-media short">${S(r.scene, r.id, { h: 160, label: r.name })}<span class="badge olive">Tribe Route</span></div>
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
      <div class="welcome-art">${S('mountain', 'welcome', { vehicle: 'motorhome', tribe: true, h: 420, label: 'A caravan parked in the mountains' })}</div>
      <div class="welcome-copy">
        ${TCT.logo(36)}
        <h2>Find your road.<br>Park anywhere.</h2>
        <p>Rent a caravan, book a park with power and water, or follow a Tribe Route across India, all in one app.</p>
        <button class="btn primary block" data-go="t/login">I'm travelling</button>
        <button class="btn secondary block" data-go="p/role">I own a caravan or land</button>
        <p class="fine">A Raw Expeditions company</p>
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
    const tab = st.tab;
    const filters = tab === 'caravans' ? ['All', 'Campervan', 'Motorhome', 'Trailer', 'Luxury'] : tab === 'parks' ? ['All', 'Power hookup', 'Showers', 'WiFi', 'Road access for big vehicles'] : ['All'];
    const f = filters.includes(st.filter) ? st.filter : 'All';
    let list = '';
    if (tab === 'caravans') list = D.caravans.filter(c => f === 'All' || c.type === f).map(caravanCard).join('');
    if (tab === 'parks') list = D.parks.filter(p => f === 'All' || p.amenities.includes(f)).map(parkCard).join('');
    if (tab === 'routes') list = D.routes.map(routeCard).join('');
    return { nav: 'explore', html: `
      <div class="explore-head">
        <p class="eyebrow">Namaste${st.signedIn ? ', Aditi' : ''}</p><h2 class="h-display">Where to next?</h2>
        <button class="search" data-go="t/map">${I('search', 20)}<span><b>Search a place</b><small>Spiti, Kutch, Goa, Coorg…</small></span></button>
        <div class="seg" role="tablist">
          ${[['caravans', 'Caravans', 'caravan'], ['parks', 'Parks', 'land'], ['routes', 'Routes', 'route']].map(([k, l, ic]) => `<button role="tab" aria-selected="${tab === k}" data-tab="${k}">${I(ic, 18)}${l}</button>`).join('')}
        </div>
      </div>
      ${filters.length > 1 ? `<div class="chips scroll-x">${filters.map(x => chip(x === 'Road access for big vehicles' ? 'Big-vehicle access' : x, x === f, `data-filter="${x}"`)).join('')}</div>` : ''}
      ${tab === 'parks' ? `<div class="note">${I('compass', 18)}<p>India has very few proper caravan parks. Every park here is checked for level ground, safe access and the hookups it lists.</p></div>` : ''}
      ${tab === 'routes' ? `<div class="note">${I('route', 18)}<p>Self-drive routes planned by <b>Raw Expeditions</b>. Caravan and parks booked together.</p></div>` : ''}
      <div class="list">${list || '<p class="empty">Nothing matches that filter yet.</p>'}</div>` };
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
      return `<button class="pin ${side}" style="left:${px.toFixed(1)}%;top:${py.toFixed(1)}%" data-go="t/park/${p.id}" aria-label="${esc(p.name)}, ${inr(p.rate)} a night"><i></i><span>${inr(p.rate)}</span></button>`;
    }).join('');
    const india = [[68.4,23.6],[69.6,22.4],[70.9,20.7],[72.6,21.4],[72.8,19],[73.4,16.5],[74.1,14.8],[74.8,12.9],[75.8,11.2],[76.3,9.5],[77.5,8.1],[78.2,8.9],[79.3,10.3],[79.9,12.2],[80.3,13.1],[80.1,15.5],[82.3,16.6],[83.3,17.7],[85.1,19.3],[86.9,20.8],[87.9,22],[89,21.8],[88.6,24.3],[88.1,25.4],[89.8,25.9],[92,25],[93.5,24],[94.6,25.5],[95.2,26.9],[97.3,28.2],[95.5,29.2],[92,27.8],[88.9,27.3],[88.1,26.6],[86,26.6],[84,27.4],[81,28.7],[80.1,30.2],[79,31],[78.4,32.5],[79.3,33.2],[78,35.3],[76,35.8],[74.5,34.8],[73.9,33.2],[74.6,32.4],[75.3,32.2],[74.6,31],[73.9,29.9],[72.3,28.2],[70.8,27.8],[70.1,26.6],[70.5,25.2],[71.1,24.4],[68.8,24.2]];
    const outline = 'M' + india.map(([g, t]) => x(g).toFixed(1) + ' ' + y(t).toFixed(1)).join(' L') + 'Z';
    return { nav: 'map', html: `${bar('Parks across India')}
      <div class="chart">
        <svg class="chart-grid" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 10} 0V100M0 ${i * 10}H100" />`).join('')}
          <path class="land" d="${outline}"/>
        </svg>
        <div class="compass">${I('compass', 44)}<span>N</span></div>
        ${[['HIMALAYA', 44, 22], ['THAR', 16, 30], ['DECCAN', 40, 58], ['BAY OF', 66, 66], ['BENGAL', 68, 71], ['ARABIAN', 4, 66], ['SEA', 8, 71]].map(([t, l, tp]) => `<span class="chart-label" style="left:${l}%;top:${tp}%">${t}</span>`).join('')}
        ${pins}
      </div>
      <div class="sheet">
        <p class="eyebrow">${D.parks.length} parks · ${D.parks.reduce((a, p) => a + p.free, 0)} pitches free this week</p>
        <div class="mini-list">${D.parks.map(p => `<button class="mini" data-go="t/park/${p.id}"><div class="mini-art">${S(p.scene, p.id, { h: 120 })}</div><div><b>${p.name}</b><small>${p.place.split(',').slice(-1)[0]} · ${inr(p.rate)}</small></div></button>`).join('')}</div>
      </div>` };
  };

  T.caravan = id => {
    const c = byId(D.caravans, id) || D.caravans[0];
    return { html: `
      <div class="hero-media">${S(c.scene, c.id, { vehicle: c.body, h: 300, label: c.name })}
        <button class="icon-btn float left" data-back aria-label="Back">${I('back', 22)}</button>
        <button class="icon-btn float right save${st.saved[c.id] ? ' on' : ''}" data-save="${c.id}" aria-label="Save">${I('heart', 20)}</button></div>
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
        <h3 class="h-sec">How you get it</h3>
        <div class="options">
          ${['Self drive', 'Delivered to a park'].map(u => `<div class="opt${c.use.includes(u) ? '' : ' off'}">${I(u === 'Self drive' ? 'key' : 'truck', 22)}<div><b>${u}</b><small>${u === 'Self drive' ? 'Pick up from ' + c.base.split(',')[0] + '. Valid licence needed.' : 'We tow or drive it to your park and set it up.'}</small></div>${c.use.includes(u) ? I('check', 18, 'ok') : '<small class="muted">Not offered</small>'}</div>`).join('')}
        </div>
        <h3 class="h-sec">On board</h3>
        <ul class="ticks">${c.features.map(f => `<li>${I('check', 16)}${f}</li>`).join('')}</ul>
        <h3 class="h-sec">Your host</h3>
        <div class="host"><span class="avatar">${c.host.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</span><div><b>${c.host.name}</b><small>${c.host.kind}${c.host.fleet > 1 ? ' · ' + c.host.fleet + ' caravans' : ''} · ID verified</small></div><button class="icon-btn" aria-label="Message host">${I('chat', 20)}</button></div>
        <h3 class="h-sec">What the tribe says</h3>
        ${D.reviews.map(r => `<blockquote class="review"><p>"${r.text}"</p><footer>${'★'.repeat(r.stars)} · ${r.by}, ${r.from}</footer></blockquote>`).join('')}
      </div>
      <div class="cta-bar"><div><b>${inr(c.rate)}</b> <small>/ night</small><small class="muted block">Free cancellation up to 7 days</small></div>
        <button class="btn primary" data-action="book-caravan" data-id="${c.id}">Choose dates</button></div>` };
  };

  T.park = id => {
    const p = byId(D.parks, id) || D.parks[0];
    const all = Object.keys(D.amenityIcon);
    return { html: `
      <div class="hero-media">${S(p.scene, p.id, { h: 300, label: p.name })}
        <button class="icon-btn float left" data-back aria-label="Back">${I('back', 22)}</button></div>
      <div class="pad detail">
        <p class="eyebrow">${p.kind}</p>
        <h2 class="h-display">${p.name}</h2>
        <p class="meta">${I('pin', 16)} ${p.place}</p>
        <p>${stars(p.rating, p.reviews)} · <b>${p.free}</b> of ${p.spots} pitches free</p>
        <p class="lead">${p.blurb}</p>
        <h3 class="h-sec">What's here</h3>
        <div class="amen-grid">${all.map(a => `<div class="${p.amenities.includes(a) ? '' : 'off'}">${I(D.amenityIcon[a], 22)}<span>${a === 'Road access for big vehicles' ? 'Big-vehicle access' : a}</span></div>`).join('')}</div>
        <h3 class="h-sec">Good to know</h3>
        <ul class="ticks plain"><li>${I('clock', 16)}Check-in from 2 pm, check-out by 11 am</li><li>${I('truck', 16)}${p.amenities.includes('Road access for big vehicles') ? 'Access road suits motorhomes and trailers' : 'Narrow last stretch: campervans recommended'}</li><li>${I('shield', 16)}Hosted by ${p.host}</li></ul>
        <h3 class="h-sec">No caravan yet?</h3>
        <p class="muted">Rent one and we'll deliver it here, set up and hooked in.</p>
        <div class="scroll-x cards-x">${D.caravans.filter(c => c.use.includes('Delivered to a park')).map(c => `<button class="mini" data-action="book-caravan" data-id="${c.id}" data-park="${p.id}"><div class="mini-art">${S(c.scene, c.id, { vehicle: c.body, h: 120 })}</div><div><b>${c.name}</b><small>${inr(c.rate)} / night</small></div></button>`).join('')}</div>
      </div>
      <div class="cta-bar"><div><b>${inr(p.rate)}</b> <small>/ pitch / night</small><small class="muted block">Bring your own caravan</small></div>
        <button class="btn primary" data-action="book-park" data-id="${p.id}">Book a pitch</button></div>` };
  };

  T.route = id => {
    const r = byId(D.routes, id) || D.routes[0];
    const c = byId(D.caravans, r.caravan);
    return { html: `
      <div class="hero-media">${S(r.scene, r.id, { vehicle: c.body, h: 280, label: r.name })}
        <button class="icon-btn float left" data-back aria-label="Back">${I('back', 22)}</button></div>
      <div class="pad detail">
        <p class="eyebrow">Tribe Route · by Raw Expeditions</p>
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
    const booked = b.kind === 'caravan' ? [5, 6, 7, 24, 25] : [];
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
        <div class="summary-chip">${S(item.scene, item.id, { vehicle: item.body, h: 120 })}<div><small class="eyebrow">${b.kind === 'caravan' ? item.type : 'Park pitch'}</small><b>${item.name}</b></div></div>
        <h3 class="h-sec">December 2026</h3>
        ${cal}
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
    const b = st.booking, q = quote(b);
    return { html: `${bar('Review & pay', true)}
      <div class="pad">
        <div class="ticket">
          <p class="eyebrow">Your trip</p>
          <h3>${b.kind === 'caravan' ? byId(D.caravans, b.id).name : byId(D.parks, b.id).name}</h3>
          <p class="meta">${b.start} Dec → ${b.end} Dec 2026 · ${b.guests} guest${b.guests > 1 ? 's' : ''}${b.kind === 'caravan' ? ' · ' + (b.mode === 'Self drive' ? 'Self drive' : 'Delivered to ' + byId(D.parks, b.park).name) : ''}</p>
        </div>
        <h3 class="h-sec">Price details</h3>
        <dl class="bill">${q.lines.map(l => `<div><dt>${l[0]}</dt><dd>${inr(l[1])}</dd></div>`).join('')}<div class="total"><dt>Total (INR)</dt><dd>${inr(q.total)}</dd></div></dl>
        <p class="fine">Demo pricing. Refundable security deposit of ${inr(b.kind === 'caravan' ? 10000 : 0)} ${b.kind === 'caravan' ? 'held at pickup.' : '— none for park pitches.'}</p>
        ${b.kind === 'caravan' && b.mode === 'Self drive' ? `<div class="note">${I('shield', 18)}<p>Driving licence and ID are checked once in the app before pickup (DigiLocker).</p></div>` : ''}
        <h3 class="h-sec">Pay with</h3>
        <div class="options">${[['UPI', 'Any UPI app', 'phone'], ['Card', 'Credit or debit', 'tag'], ['Pay at pickup', '20% now, rest on arrival', 'clock']].map(([k, s, ic]) => `<button class="opt sel${b.pay === k ? ' on' : ''}" data-pay="${k}">${I(ic, 22)}<div><b>${k}</b><small>${s}</small></div><span class="radio"></span></button>`).join('')}</div>
      </div>
      <div class="cta-bar"><div><b>${inr(b.pay === 'Pay at pickup' ? q.total * 0.2 : q.total)}</b> <small>${b.pay === 'Pay at pickup' ? 'due now' : 'total'}</small></div>
        <button class="btn primary" data-action="pay">Confirm & pay</button></div>` };
  };

  T.confirmed = () => {
    const t = st.trips[0];
    const name = t.kind === 'caravan' ? byId(D.caravans, t.id).name : byId(D.parks, t.id).name;
    return { html: `
      <div class="confirm">
        <div class="stamp">${I('check', 40)}</div>
        <p class="eyebrow">Booking confirmed</p>
        <h2 class="h-display">Welcome to the tribe.</h2>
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
    const row = t => { const it = t.kind === 'caravan' ? byId(D.caravans, t.id) : byId(D.parks, t.id); return `<div class="trip"><div class="mini-art">${S(it.scene, it.id, { vehicle: it.body, h: 120 })}</div><div><small class="eyebrow">${t.past ? 'Completed' : 'Upcoming'} · ${t.ref}</small><b>${it.name}</b><small>${t.start} → ${t.end} · ${t.nights} nights</small></div></div>`; };
    return { nav: 'trips', html: `${bar('My trips')}
      <div class="pad">
        <h3 class="h-sec">Upcoming</h3>
        ${up.length ? up.map(row).join('') : `<div class="empty-card">${I('caravan', 32)}<p>No trips booked yet.</p><button class="btn secondary" data-go="t/explore">Find a caravan</button></div>`}
        <h3 class="h-sec">Past</h3>${past.map(row).join('')}
      </div>` };
  };

  T.profile = () => ({ nav: 'profile', html: `${bar('Profile')}
    <div class="pad">
      <div class="host big"><span class="avatar">AK</span><div><b>Aditi Kulkarni</b><small>+91 ${esc(st.phone)} · Pune</small></div></div>
      <div class="verify">${I('shield', 20)}<div><b>Licence and ID verified</b><small>via DigiLocker</small></div>${I('check', 18, 'ok')}</div>
      <h3 class="h-sec">Saved</h3>
      <div class="scroll-x cards-x">${D.caravans.filter(c => st.saved[c.id]).map(c => `<button class="mini" data-go="t/caravan/${c.id}"><div class="mini-art">${S(c.scene, c.id, { vehicle: c.body, h: 120 })}</div><div><b>${c.name}</b><small>${inr(c.rate)} / night</small></div></button>`).join('') || '<p class="muted">Tap the heart on any caravan to save it.</p>'}</div>
      <ul class="menu">
        <li><button data-go="p/role">${I('switch', 20)}<span>Switch to the Partner app<small>List a caravan or open your land</small></span>${I('chevron', 18)}</button></li>
        <li><button data-action="theme">${I('settings', 20)}<span>Night mode<small>${document.documentElement.dataset.theme === 'night' ? 'On' : 'Off'}</small></span>${I('chevron', 18)}</button></li>
        <li><button>${I('chat', 20)}<span>Help & roadside support<small>24 × 7 on WhatsApp</small></span>${I('chevron', 18)}</button></li>
        <li><button data-action="reset">${I('close', 20)}<span>Reset demo<small>Clears trips and requests</small></span>${I('chevron', 18)}</button></li>
      </ul>
    </div>` });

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
        <div class="card-media short">${S(c.scene, c.id, { vehicle: c.body, h: 160 })}<span class="badge ${l.status === 'Live' ? 'olive' : ''}">${l.status}</span></div>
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
    't/book': T.book, 't/checkout': T.checkout, 't/confirmed': T.confirmed, 't/trips': T.trips, 't/profile': T.profile,
    'p/role': Pp.role, 'p/caravan': Pp.caravan, 'p/land': Pp.land, 'p/submitted': Pp.submitted, 'p/home': Pp.home, 'p/requests': Pp.requests, 'p/listings': Pp.listings, 'p/plans': Pp.plans
  };
  const NAV = {
    t: [['explore', 'Explore', 'compass', 't/explore'], ['map', 'Map', 'map', 't/map'], ['trips', 'Trips', 'trips', 't/trips'], ['profile', 'Profile', 'user', 't/profile']],
    p: [['home', 'Home', 'home', 'p/home'], ['requests', 'Requests', 'inbox', 'p/requests'], ['listings', 'Listings', 'list', 'p/listings'], ['plans', 'Plans', 'tag', 'p/plans']]
  };
  let lastKey = '';

  function render() {
    const h = fromHash(location.hash);
    const parts = h.split('/');
    const key = parts[0] + '/' + parts[1];
    const fn = ROUTES[key] || T.welcome;
    const app = parts[0] === 'p' ? 'p' : 't';
    const out = fn(parts[2]);
    const screen = $('#screen');
    const keepScroll = key === lastKey;
    const y = screen.scrollTop;
    screen.innerHTML = out.html;
    screen.classList.toggle('has-cta', !!$('.cta-bar', screen));
    screen.classList.toggle('has-nav', !!out.nav);
    $('#tabbar').innerHTML = out.nav ? NAV[app].map(([k, l, ic, to]) => `<button data-go="${to}" class="${out.nav === k ? 'on' : ''}" aria-current="${out.nav === k ? 'page' : 'false'}">${I(ic, 22)}<span>${l}</span></button>`).join('') : '';
    $('#tabbar').hidden = !out.nav;
    screen.scrollTop = keepScroll ? y : 0;
    lastKey = key;
    $('.device').classList.toggle('dark-top', key === 'p/home');
    document.body.dataset.app = app;
    // showcase panel state
    document.querySelectorAll('[data-jump]').forEach(a => a.classList.toggle('on', a.dataset.jump === h || (a.dataset.jump.split('/').slice(0, 2).join('/') === key && !a.dataset.exact)));
    document.querySelectorAll('[data-app-switch]').forEach(b => b.setAttribute('aria-pressed', b.dataset.appSwitch === app));
    if (st.toast) { toast(st.toast); st.toast = ''; }
  }

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- events ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('button, [data-go], [data-jump]');
    if (!el) return;
    const d = el.dataset;
    if (d.save) { e.stopPropagation(); st.saved[d.save] = !st.saved[d.save]; save(); toast(st.saved[d.save] ? 'Saved to your list' : 'Removed from saved'); render(); return; }
    if (d.jump) { e.preventDefault(); go(d.jump); return; }
    if (d.appSwitch) { go(d.appSwitch === 'p' ? 'p/home' : 't/explore'); return; }
    if ('back' in d) { history.length > 1 ? history.back() : go('t/explore'); return; }
    if (d.tab) { st.tab = d.tab; st.filter = 'All'; save(); render(); return; }
    if (d.filter) { st.filter = d.filter; save(); render(); return; }
    if (d.day) {
      const n = +d.day, b = st.booking;
      if (!b.start || b.end || n <= b.start) { b.start = n; b.end = null; }
      else {
        const blocked = (b.kind === 'caravan' ? [5, 6, 7, 24, 25] : []).some(x => x > b.start && x < n);
        if (blocked) { toast('Those dates include a booked night'); b.start = n; b.end = null; } else b.end = n;
      }
      save(); render(); return;
    }
    if (d.guests) { const b = st.booking; const max = b.kind === 'caravan' ? byId(D.caravans, b.id).sleeps : 6; b.guests = Math.min(max, Math.max(1, b.guests + +d.guests)); save(); render(); return; }
    if (d.mode) { st.booking.mode = d.mode; save(); render(); return; }
    if (d.pay) { st.booking.pay = d.pay; save(); render(); return; }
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
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.bind === 'phone') { st.phone = t.value; save(); }
    if (t.dataset.onbText) { st.onb[t.dataset.onbText] = t.value; save(); }
    if ('rate' in t.dataset) { st.onb.rate = +t.value; save(); const s = $('#screen').scrollTop; render(); $('#screen').scrollTop = s; const r = $('[data-rate]'); r && r.focus(); }
  });
  document.addEventListener('change', e => {
    if ('bindPark' in e.target.dataset) { st.booking.park = e.target.value; save(); render(); }
  });

  function action(a, d) {
    if (a === 'signin') { st.signedIn = true; save(); go('t/explore'); }
    if (a === 'book-caravan') { const c = byId(D.caravans, d.id); Object.assign(st.booking, { kind: 'caravan', id: d.id, guests: Math.min(st.booking.guests, c.sleeps), mode: d.park ? 'Delivered to a park' : c.use[0], park: d.park || st.booking.park }); if ([5, 6, 7, 24, 25].some(x => x >= st.booking.start && x < (st.booking.end || 0))) { st.booking.start = 12; st.booking.end = 16; } save(); go('t/book'); }
    if (a === 'book-park') { Object.assign(st.booking, { kind: 'park', id: d.id, guests: Math.min(st.booking.guests, 6) }); save(); go('t/book'); }
    if (a === 'pay') {
      const b = st.booking, q = quote(b);
      const ref = 'TCT-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      st.trips.unshift({ ref, kind: b.kind, id: b.id, start: b.start + ' Dec', end: b.end + ' Dec', nights: q.n, total: q.total, paid: b.pay === 'Pay at pickup' ? q.total * 0.2 : q.total });
      save(); go('t/confirmed');
    }
    if (a === 'role') { st.onb.role = d.role; st.onb.photos = 0; save(); go('p/' + d.role + '/1'); }
    if (a === 'photo') { st.onb.photos = Math.min(6, st.onb.photos + 1); save(); render(); }
    if (a === 'partner-home') { st.partnerIn = true; save(); go('p/home'); }
    if (a === 'theme') { const n = document.documentElement.dataset.theme === 'night' ? 'kraft' : 'night'; document.documentElement.dataset.theme = n; try { localStorage.setItem('tct-theme', n); } catch (e) { } render(); }
    if (a === 'reset') { st = fresh(); save(); toast('Demo reset'); go('t/welcome'); }
  }

  try { const th = localStorage.getItem('tct-theme'); if (th) document.documentElement.dataset.theme = th; } catch (e) { }
  window.addEventListener('hashchange', render);
  render();
})();
