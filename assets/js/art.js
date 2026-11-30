/* The Caravan Tribe — icons and illustrated scenes (all drawn in SVG, no photos). */
window.TCT = window.TCT || {};

(function () {
  const P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    trips: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    inbox: '<path d="M3 13h5l1 3h6l1-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    wc: '<path d="M5 3h14v6a7 7 0 0 1-14 0z"/><path d="M8 16v5h8v-5"/>',
    shower: '<path d="M4 20V8a4 4 0 0 1 8 0"/><path d="M8 8h8"/><path d="M10 12v1M14 12v1M12 15v1M16 15v1M10 18v1M14 18v1"/>',
    bin: '<path d="M4 6h16M9 6V4h6v2M6 6l1 15h10l1-15"/>',
    tree: '<path d="M12 3 5 13h4l-3 5h12l-3-5h4z"/><path d="M12 18v3"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r=".8"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    truck: '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    back: '<path d="M15 5 8 12l7 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    pin: '<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M4.5 16.5 10 13M19.5 16.5 14 13"/>',
    bed: '<path d="M3 18V7M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11" r="2"/>',
    fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10"/><path d="M14 8h2l3 3v7a2 2 0 0 1-4 0v-3h-1"/>',
    gear: '<circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v10M12 8v10M18 8v4H6"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    rupee: '<path d="M6 4h12M6 9h12M6 4h3a5 5 0 0 1 0 10H6l8 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    device: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
    phone: '<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    caravan: '<path d="M2 16V8a2 2 0 0 1 2-2h12a5 5 0 0 1 5 5v5z"/><path d="M21 16h1M6 10h4v3H6zM13 10h3v6"/><circle cx="8" cy="17" r="2"/>',
    land: '<path d="M2 20h20"/><path d="M4 20 9 11l4 6 3-4 4 7"/><circle cx="17" cy="6" r="2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    switch: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    calendarCheck: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    level: '<path d="M3 17h18M5 17V9h14v8"/><path d="M9 13h6"/><circle cx="12" cy="13" r="1"/>',
    food: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 3v18M17 3c-2 0-3 2.5-3 6s1 4 3 4v8"/>',
    fire: '<path d="M12 3s5 4.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3 .5-5.5.5-8z"/><path d="M5 21h14"/>',
    paw: '<circle cx="7" cy="9" r="1.8"/><circle cx="11" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z"/>',
    laundry: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="4.5"/><path d="M8 6h2"/>',
    aid: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M9 6V4h6v2M12 10v6M9 13h6"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    compare: '<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/><path d="M6.5 8v8M17.5 8v8"/>',
    sos: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
    cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12M12 9S10 4 7.5 5 9 9 12 9zM12 9s2-5 4.5-4S15 9 12 9z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.7.8 3 2.6 3.5 5.2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.7-2.5 2-2.5 4M12 17v.5"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    send: '<path d="m4 12 16-8-6 16-2-7z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    card: '<rect x="3" y="6" width="18" height="13" rx="1"/><path d="M3 10h18M7 15h4"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'
  };

  TCT.icon = function (name, size, extra) {
    const s = size || 20;
    return '<svg class="ic ' + (extra || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  };

  // Seeded random so each card's scene is stable between renders.
  function rng(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  function ridge(r, y, amp, steps, w, h) {
    let d = 'M0 ' + h + ' L0 ' + y;
    for (let i = 1; i <= steps; i++) {
      const x = (w / steps) * i;
      const yy = y - r() * amp + (i % 2 ? amp * 0.15 : -amp * 0.1);
      d += ' L' + x.toFixed(1) + ' ' + yy.toFixed(1);
    }
    return d + ' L' + w + ' ' + h + 'Z';
  }

  // Six-ink palettes: deodar, forest, ember, turmeric, parchment, Kangra indigo (plus flat tints for stepped bokashi skies).
  const PAL = {
    mountain: { sky: ['#7C87A8', '#A3AABF', '#C9CCD2', '#E8E4DA'], sun: '#F6F1E7', far: '#55628A', mid: '#2F5D46', near: '#1F2A24', snow: '#F6F1E7' },
    desert: { sky: ['#C77A4E', '#D8995A', '#E5B66E', '#F0D9A8'], sun: '#F6F1E7', far: '#C9962B', mid: '#A84E2A', near: '#6E3219' },
    coast: { sky: ['#A9B3C6', '#C6CBD2', '#E0DED6', '#F6F1E7'], sun: '#F6F1E7', far: '#55628A', mid: '#2B3A67', near: '#1F2A24', ground: '#E5C98F' },
    forest: { sky: ['#D9B567', '#E5C989', '#EEDCB0', '#F6F1E7'], sun: '#A84E2A', far: '#6F8A6A', mid: '#2F5D46', near: '#1F2A24', ground: '#1F2A24' },
    salt: { sky: ['#8E95AE', '#B6B9C3', '#DAD8D0', '#F2EEE5'], sun: '#F6F1E7', far: '#55628A', mid: '#C9C2B2', near: '#F6F1E7', ground: '#F6F1E7' }
  };

  function vehicle(body, x, y, sc, col) {
    const c = col || '#1F2A24';
    const w = '#F6F1E7';
    let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')">';
    if (body === 'trailer') {
      g += '<path d="M10 0h70a18 18 0 0 1 18 18v22H4V6a6 6 0 0 1 6-6z" fill="' + w + '" stroke="' + c + '" stroke-width="3"/>' +
        '<path d="M4 26h94" stroke="' + c + '" stroke-width="3"/><path d="M4 30h94" stroke="#2B3A67" stroke-width="4"/><rect x="16" y="8" width="22" height="12" rx="2" fill="' + c + '"/>' +
        '<rect x="60" y="8" width="14" height="28" fill="none" stroke="' + c + '" stroke-width="3"/>' +
        '<path d="M98 34h20" stroke="' + c + '" stroke-width="3"/><circle cx="44" cy="42" r="7" fill="' + c + '"/>';
    } else if (body === 'campervan') {
      g += '<path d="M6 6a6 6 0 0 1 6-6h58l20 18v24H6z" fill="' + w + '" stroke="' + c + '" stroke-width="3"/>' +
        '<path d="M6 24h84" stroke="' + c + '" stroke-width="3"/><path d="M6 28h84" stroke="#A84E2A" stroke-width="4"/><path d="M72 3l15 14H72z" fill="' + c + '"/>' +
        '<rect x="16" y="7" width="18" height="11" rx="2" fill="' + c + '"/><rect x="40" y="7" width="18" height="11" rx="2" fill="' + c + '"/>' +
        '<path d="M14 -4h44" stroke="' + c + '" stroke-width="3"/>' +
        '<circle cx="22" cy="44" r="7" fill="' + c + '"/><circle cx="74" cy="44" r="7" fill="' + c + '"/>';
    } else {
      g += '<path d="M4 0h86a8 8 0 0 1 8 8v8l14 8v18H4z" fill="' + w + '" stroke="' + c + '" stroke-width="3"/>' +
        '<path d="M4 28h108" stroke="' + c + '" stroke-width="3"/><path d="M4 32h108" stroke="#2F5D46" stroke-width="4"/><path d="M98 16h8l6 6v4H98z" fill="' + c + '"/>' +
        '<rect x="14" y="7" width="20" height="12" rx="2" fill="' + c + '"/><rect x="40" y="7" width="20" height="12" rx="2" fill="' + c + '"/>' +
        '<rect x="70" y="7" width="12" height="26" fill="none" stroke="' + c + '" stroke-width="3"/>' +
        '<circle cx="24" cy="44" r="7" fill="' + c + '"/><circle cx="90" cy="44" r="7" fill="' + c + '"/>';
    }
    return g + '</g>';
  }

  TCT.scene = function (kind, seed, opts) {
    const o = opts || {};
    const W = 400, H = o.h || 260;
    const p = PAL[kind] || PAL.mountain;
    const r = rng(seed + kind);
    const id = 'g' + Math.floor(r() * 1e9);
    let s = '<svg class="scene" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + (o.label || 'Illustration') + '">';
    // stepped bokashi sky: flat bands, like woodblock horizons and six-ink silkscreen posters
    const bands = p.sky.length, bandH = H * 0.66 / bands;
    s += '<rect width="' + W + '" height="' + H + '" fill="' + p.sky[bands - 1] + '"/>';
    for (let i = 0; i < bands - 1; i++) s += '<rect y="' + (i * bandH).toFixed(1) + '" width="' + W + '" height="' + (bandH + 1).toFixed(1) + '" fill="' + p.sky[i] + '"/>';
    const sx = 60 + r() * 280, sy = H * (0.2 + r() * 0.1);
    s += '<circle cx="' + sx.toFixed(0) + '" cy="' + sy.toFixed(0) + '" r="' + (H * 0.1).toFixed(0) + '" fill="' + p.sun + '"/>';
    void id;

    if (kind === 'mountain') {
      const far = ridge(r, H * 0.42, H * 0.22, 9, W, H);
      s += '<path d="' + far + '" fill="' + p.far + '"/>';
      s += '<path d="' + far + '" fill="' + p.snow + '" opacity=".9" clip-path="inset(0 0 ' + (H * 0.68).toFixed(0) + 'px 0)"/>';
      const mid = ridge(r, H * 0.55, H * 0.2, 7, W, H);
      s += '<path d="' + mid + '" fill="#A84E2A" opacity=".22" transform="translate(2 -1.5)"/>'; // print misregistration
      s += '<path d="' + mid + '" fill="' + p.mid + '"/>';
      s += '<path d="' + ridge(r, H * 0.72, H * 0.12, 12, W, H) + '" fill="' + p.near + '"/>';
    } else if (kind === 'desert') {
      s += '<path d="M0 ' + H * 0.6 + ' Q100 ' + H * 0.45 + ' 210 ' + H * 0.58 + ' T400 ' + H * 0.52 + ' V' + H + ' H0Z" fill="' + p.far + '"/>';
      s += '<path d="M0 ' + H * 0.72 + ' Q140 ' + H * 0.58 + ' 260 ' + H * 0.7 + ' T400 ' + H * 0.66 + ' V' + H + ' H0Z" fill="' + p.mid + '"/>';
      s += '<path d="M0 ' + H * 0.84 + ' Q120 ' + H * 0.76 + ' 240 ' + H * 0.83 + ' T400 ' + H * 0.8 + ' V' + H + ' H0Z" fill="' + p.near + '"/>';
    } else if (kind === 'coast') {
      s += '<path d="' + ridge(r, H * 0.52, H * 0.1, 6, W, H) + '" fill="' + p.far + '"/>';
      s += '<rect y="' + H * 0.58 + '" width="' + W + '" height="' + H * 0.2 + '" fill="' + p.mid + '"/>';
      for (let i = 0; i < 6; i++) s += '<path d="M' + (20 + i * 70) + ' ' + (H * 0.64 + (i % 2) * 10) + 'h30" stroke="' + p.sun + '" stroke-width="2" opacity=".5"/>';
      s += '<path d="M0 ' + H * 0.78 + ' Q200 ' + H * 0.72 + ' 400 ' + H * 0.8 + ' V' + H + ' H0Z" fill="' + p.ground + '"/>';
      // palm
      const px = 330 + r() * 40;
      s += '<path d="M' + px + ' ' + H + ' Q' + (px - 8) + ' ' + H * 0.6 + ' ' + (px + 6) + ' ' + H * 0.42 + '" stroke="' + p.near + '" stroke-width="6" fill="none"/>';
      for (let a = 0; a < 5; a++) {
        const ang = -2.6 + a * 0.55; const ex = px + 6 + Math.cos(ang) * 46; const ey = H * 0.42 + Math.sin(ang) * 30 + 18;
        s += '<path d="M' + (px + 6) + ' ' + H * 0.42 + ' Q' + ((px + 6 + ex) / 2) + ' ' + (H * 0.42 - 16) + ' ' + ex.toFixed(0) + ' ' + ey.toFixed(0) + '" stroke="' + p.near + '" stroke-width="5" fill="none" stroke-linecap="round"/>';
      }
    } else if (kind === 'forest') {
      const fr = ridge(r, H * 0.5, H * 0.12, 8, W, H);
      s += '<path d="' + fr + '" fill="#2B3A67" opacity=".18" transform="translate(2 -1.5)"/>';
      s += '<path d="' + fr + '" fill="' + p.far + '"/>';
      for (let i = 0; i < 22; i++) {
        const x = r() * W, hh = H * (0.18 + r() * 0.16), base = H * (0.7 + r() * 0.08);
        s += '<path d="M' + x.toFixed(0) + ' ' + (base - hh).toFixed(0) + ' L' + (x - hh * 0.28).toFixed(0) + ' ' + base.toFixed(0) + ' H' + (x + hh * 0.28).toFixed(0) + 'Z" fill="' + (i % 3 ? p.mid : p.near) + '"/>';
      }
      s += '<rect y="' + H * 0.76 + '" width="' + W + '" height="' + H * 0.24 + '" fill="' + p.ground + '"/>';
    } else if (kind === 'salt') {
      s += '<path d="' + ridge(r, H * 0.6, H * 0.05, 10, W, H) + '" fill="' + p.far + '"/>';
      s += '<rect y="' + H * 0.64 + '" width="' + W + '" height="' + H * 0.36 + '" fill="' + p.near + '"/>';
      s += '<rect y="' + H * 0.64 + '" width="' + W + '" height="2" fill="#2B3A67" opacity=".35"/>';
      for (let i = 0; i < 9; i++) s += '<path d="M' + (r() * W).toFixed(0) + ' ' + (H * (0.7 + r() * 0.25)).toFixed(0) + ' l' + (20 + r() * 40).toFixed(0) + ' ' + (r() * 12 - 6).toFixed(0) + '" stroke="' + p.far + '" stroke-width="1.5"/>';
    }

    if (o.vehicle) {
      const ground = kind === 'salt' ? H * 0.74 : kind === 'coast' ? H * 0.8 : H * 0.8;
      s += vehicle(o.vehicle, W * 0.3, ground - 46, 1.15, '#1F2A24');
    }
    if (o.tribe) {
      // campfire + tents for the welcome scene
      s += '<g transform="translate(70 ' + (H * 0.8) + ')"><path d="M0 0 18-34 36 0z" fill="#f6ecd6" stroke="#1c1a12" stroke-width="3"/><path d="M18-34v34" stroke="#1c1a12" stroke-width="2"/></g>';
      s += '<g transform="translate(300 ' + (H * 0.84) + ')"><path d="M-8 0 0-18 8 0z" fill="#A84E2A"/><path d="M-4 0 0-10 4 0z" fill="#C9962B"/><path d="M-12 2h24" stroke="#1F2A24" stroke-width="3"/></g>';
    }
    // paper grain (shared filter defined once in the page)
    s += '<rect width="' + W + '" height="' + H + '" filter="url(#tct-grain)" opacity=".5" style="mix-blend-mode:multiply"/>';
    return s + '</svg>';
  };

  // Faces for the 360° box model: side (both sides), front, back and roof.
  TCT.faces = function (body) {
    const c = '#1F2A24', w = '#F6F1E7', acc = '#2F5D46';
    const side = flip => '<svg viewBox="-4 -10 124 64" preserveAspectRatio="none"><g transform="' + (flip ? 'translate(116 0) scale(-1 1)' : '') + '">' + vehicle(body, 0, 0, 1, c) + '<path d="M6 30h' + (body === 'campervan' ? 84 : 100) + '" stroke="' + acc + '" stroke-width="4"/></g></svg>';
    const front = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="3" y="3" width="94" height="94" rx="8" fill="' + w + '" stroke="' + c + '" stroke-width="4"/>' +
      (body === 'trailer' ? '<path d="M50 70v28" stroke="' + c + '" stroke-width="5"/><rect x="20" y="16" width="60" height="26" rx="3" fill="' + c + '"/>'
        : '<rect x="10" y="12" width="80" height="34" rx="4" fill="' + c + '"/><circle cx="20" cy="70" r="7" fill="#f6c25a" stroke="' + c + '" stroke-width="3"/><circle cx="80" cy="70" r="7" fill="#f6c25a" stroke="' + c + '" stroke-width="3"/><rect x="34" y="64" width="32" height="12" rx="2" fill="none" stroke="' + c + '" stroke-width="3"/>') +
      '<path d="M3 56h94" stroke="' + acc + '" stroke-width="5"/></svg>';
    const back = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="3" y="3" width="94" height="94" rx="6" fill="' + w + '" stroke="' + c + '" stroke-width="4"/><rect x="18" y="14" width="64" height="28" rx="3" fill="' + c + '"/><circle cx="14" cy="76" r="6" fill="#c85a1e"/><circle cx="86" cy="76" r="6" fill="#c85a1e"/><rect x="38" y="70" width="24" height="12" fill="none" stroke="' + c + '" stroke-width="3"/><path d="M3 56h94" stroke="' + acc + '" stroke-width="5"/></svg>';
    const roof = '<svg viewBox="0 0 200 100" preserveAspectRatio="none"><rect x="3" y="3" width="194" height="94" rx="10" fill="#e9dcc0" stroke="' + c + '" stroke-width="4"/><rect x="30" y="22" width="60" height="56" fill="#2b3a5c" stroke="' + c + '" stroke-width="3"/><path d="M30 41h60M30 60h60M50 22v56M70 22v56" stroke="#8aa0c8" stroke-width="1.5"/><rect x="120" y="34" width="30" height="32" rx="3" fill="none" stroke="' + c + '" stroke-width="3"/></svg>';
    return { left: side(false), right: side(true), front, back, roof };
  };

  // Map glyphs: square courtyard "padav" for parks; 8-tick survey compass ring.
  TCT.padav = function (size) {
    const z = size || 22;
    return '<svg width="' + z + '" height="' + z + '" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="currentColor"/><rect x="8" y="8" width="8" height="8" fill="var(--surface-raised)"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5" stroke="var(--surface-raised)" stroke-width="1.6"/></svg>';
  };
  TCT.compassRing = function (size) {
    const z = size || 48; let t = '';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r1 = i % 2 ? 17 : 14, x1 = 24 + Math.sin(a) * r1, y1 = 24 - Math.cos(a) * r1, x2 = 24 + Math.sin(a) * 21, y2 = 24 - Math.cos(a) * 21; t += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '"/>'; }
    return '<svg width="' + z + '" height="' + z + '" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="24" r="21"/>' + t + '<path d="M24 9 27 24 24 39 21 24z" fill="currentColor" stroke="none" opacity=".85"/><text x="24" y="7.5" font-size="6" text-anchor="middle" fill="currentColor" stroke="none" font-family="Figtree">N</text></svg>';
  };

  // Round navigator's seal: "Raw Expeditions" around the top, a place line around the bottom, a mark in the middle.
  let sealN = 0;
  TCT.seal = function (label, size, opts) {
    const o = opts || {}, z = size || 88, id = 'seal' + (++sealN);
    const top = o.top || 'RAW EXPEDITIONS', bottom = o.bottom || 'BIR · HIMACHAL';
    let ticks = '';
    for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, r1 = i % 4 ? 41.5 : 40, x1 = 50 + Math.sin(a) * r1, y1 = 50 - Math.cos(a) * r1, x2 = 50 + Math.sin(a) * 43.5, y2 = 50 - Math.cos(a) * 43.5; ticks += '<path d="M' + x1.toFixed(2) + ' ' + y1.toFixed(2) + 'L' + x2.toFixed(2) + ' ' + y2.toFixed(2) + '"/>'; }
    return '<svg class="seal" width="' + z + '" height="' + z + '" viewBox="0 0 100 100" role="img" aria-label="' + top.toLowerCase().replace(/(^|\s)\S/g, s => s.toUpperCase()) + ': ' + label + '">' +
      '<defs><path id="' + id + 't" d="M50 50 m-33 0 a33 33 0 1 1 66 0"/><path id="' + id + 'b" d="M50 50 m-37.5 0 a37.5 37.5 0 0 0 75 0"/></defs>' +
      '<circle cx="50" cy="50" r="48" fill="var(--seal-bg, #F6F1E7)"/>' +
      '<g fill="none" stroke="var(--seal-ink, #2B3A67)" stroke-width="1.2"><circle cx="50" cy="50" r="46.5"/><circle cx="50" cy="50" r="44.5" stroke-width=".6"/>' + ticks + '<circle cx="50" cy="50" r="25"/></g>' +
      '<g fill="var(--seal-ink, #2B3A67)" font-family="Figtree, sans-serif" font-weight="700" letter-spacing="1.6">' +
      '<text font-size="8.4"><textPath href="#' + id + 't" startOffset="50%" text-anchor="middle">' + top + '</textPath></text>' +
      '<text font-size="6.2" letter-spacing="1.2"><textPath href="#' + id + 'b" startOffset="50%" text-anchor="middle">' + bottom + '</textPath></text>' +
      '<path d="M50 30 53 47 50 70 47 47z" opacity=".9"/><path d="M30 50 47 47 70 50 47 53z" opacity=".35"/>' +
      '<rect x="27" y="45" width="46" height="10" rx="1.5" fill="var(--seal-accent, #A84E2A)"/>' +
      '<text x="50" y="52.6" font-size="6" text-anchor="middle" fill="#FFFDF8" letter-spacing="1">' + label + '</text></g></svg>';
  };

  TCT.logo = function (size, light) {
    const c = light ? 'var(--cream)' : 'var(--primary)';
    const s = size || 28;
    return '<span class="logo" style="color:' + c + '">' +
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" stroke-width="2.5"/>' +
      '<path d="M10 30 18 18l5 7 4-5 11 10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M12 33h17a5 5 0 0 1 5 5v0H12z" fill="currentColor"/><circle cx="17" cy="38.5" r="2.2" fill="' + (light ? 'var(--olive-900)' : 'var(--surface-raised)') + '"/><path d="M34 37h5" stroke="currentColor" stroke-width="2.5"/></svg>' +
      '<span class="logo-word"><small>The</small>Caravan Tribe</span></span>';
  };
})();
