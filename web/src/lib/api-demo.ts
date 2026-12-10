// Demo backend: the same interface as Supabase, kept in this browser's storage.
// It follows the same rules as the database (status changes, date clashes, who can do what)
// so the app behaves the same before and after the real backend is connected.
import type { Api, ListingQuery } from './api';
import type { Booking, Listing, ListingStatus, Photo, Profile, Review } from './types';
import { SAMPLE } from './art';
import { blobToDataUrl, shrinkImage } from './images';
import { addDays, nightsBetween, today } from './pricing';

const KEY = 'tct-demo-v1';
const SAMPLE_HOST = 'sample-host-raw-expeditions';
export const DEMO_CODE = '123456';

interface Db {
  session: { userId: string; email: string } | null;
  users: Record<string, string>;            // email -> id
  profiles: Record<string, Profile>;
  listings: Listing[];
  photos: Photo[];
  blocked: { listing_id: string; day: string }[];
  bookings: Booking[];
  reviews: Review[];
  waitlist: unknown[];
  survey: unknown[];
}

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36));
const now = () => new Date().toISOString();
const fail = (m: string): never => { throw new Error(m); };
const wait = (ms = 120) => new Promise(r => setTimeout(r, ms));

function seed(): Db {
  const db: Db = { session: null, users: {}, profiles: {}, listings: [], photos: [], blocked: [], bookings: [], reviews: [], waitlist: [], survey: [] };
  db.profiles[SAMPLE_HOST] = { id: SAMPLE_HOST, full_name: 'Raw Expeditions', phone: null, city: 'Bir', is_host: true, is_admin: false };
  const base = { host_id: SAMPLE_HOST, status: 'live' as ListingStatus, review_note: null, is_sample: true, rating: null, review_count: 0, created_at: now(), updated_at: now(), lat: null, lng: null, caravan_type: null, sleeps: null, gearbox: null, fuel: null, drive: null, use_modes: [], features: [], deposit: 0, place_kind: null, amenities: [], spots: null, photos: [] };
  const useMap: Record<string, 'self_drive' | 'delivered'> = { 'Self drive': 'self_drive', 'Delivered to a park': 'delivered' };
  const addPhoto = (lid: string, key: string) => {
    const p = SAMPLE.photos[key];
    if (p) db.photos.push({ id: uuid(), listing_id: lid, path: p.src, url: p.src, position: 0, credit: `Photo: ${p.by} on Unsplash` });
  };
  for (const c of SAMPLE.caravans) {
    const id = 'sample-' + c.id;
    db.listings.push({ ...base, id, kind: 'caravan', title: c.name, summary: c.blurb, region: c.region, place: c.base, rate: c.rate, caravan_type: c.type, sleeps: c.sleeps, gearbox: c.gearbox, fuel: c.fuel, drive: c.drive, use_modes: c.use.map((u: string) => useMap[u]), features: c.features, deposit: 10000 });
    addPhoto(id, c.id);
  }
  for (const p of SAMPLE.parks) {
    const id = 'sample-' + p.id;
    db.listings.push({ ...base, id, kind: 'park', title: p.name, summary: p.blurb, region: p.region, place: p.place, lat: p.lat, lng: p.lng, rate: p.rate, place_kind: p.kind, amenities: p.amenities, spots: p.spots });
    addPhoto(id, p.id);
  }
  return db;
}

export function createDemoApi(): Api {
  let db: Db;
  try { db = JSON.parse(localStorage.getItem(KEY) || 'null') || seed(); } catch { db = seed(); }
  const listeners = new Set<(s: { userId: string; email: string } | null) => void>();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch { fail('This browser is out of space for demo data. Remove a few photos and try again.'); }
  };
  const me = () => db.session?.userId || fail('Please sign in first.');
  const isAdmin = () => !!(db.session && db.profiles[db.session.userId]?.is_admin);
  const withPhotos = (l: Listing): Listing => ({
    ...l,
    photos: db.photos.filter(p => p.listing_id === l.id).sort((a, b) => a.position - b.position),
    host_name: l.is_sample ? 'Raw Expeditions' : db.profiles[l.host_id]?.full_name.split(' ')[0],
  });
  const listingOf = (id: string) => db.listings.find(l => l.id === id);
  const taken = (lid: string, start: string, end: string, ignore?: string) =>
    db.bookings.some(b => b.listing_id === lid && b.status === 'accepted' && b.id !== ignore && b.start_date < end && start < b.end_date)
    || db.blocked.some(d => d.listing_id === lid && d.day >= start && d.day < end);
  const decorate = (b: Booking): Booking => {
    const l = listingOf(b.listing_id);
    return {
      ...b,
      listing: l ? withPhotos(l) : undefined,
      traveller: db.profiles[b.traveller_id] ? { full_name: db.profiles[b.traveller_id].full_name, phone: db.profiles[b.traveller_id].phone, city: db.profiles[b.traveller_id].city } : null,
      host: b.status === 'accepted' || b.status === 'completed' ? { full_name: db.profiles[b.host_id]?.full_name || '', phone: db.profiles[b.host_id]?.phone || null } : null,
      reviewed: db.reviews.some(r => r.booking_id === b.id),
    };
  };
  const refreshRating = (lid: string) => {
    const rs = db.reviews.filter(r => r.listing_id === lid), l = listingOf(lid);
    if (!l) return;
    l.review_count = rs.length;
    l.rating = rs.length ? Math.round((rs.reduce((a, r) => a + r.stars, 0) / rs.length) * 10) / 10 : null;
  };

  return {
    mode: 'demo',

    async getSession() { return db.session ? { ...db.session } : null; },
    onAuthChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },
    async sendCode(email) {
      await wait(400);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('Enter a valid email address.');
    },
    async verifyCode(email, code) {
      await wait(300);
      if (code !== DEMO_CODE) fail(`That code is wrong. In the demo the code is ${DEMO_CODE}.`);
      const e = email.trim().toLowerCase();
      let id = db.users[e];
      if (!id) {
        id = uuid(); db.users[e] = id;
        // demo users are also admins, so the approval queue can be tried
        db.profiles[id] = { id, full_name: '', phone: null, city: null, is_host: false, is_admin: true };
      }
      db.session = { userId: id, email: e }; save();
      listeners.forEach(cb => cb(db.session));
      return { ...db.session };
    },
    async signOut() { db.session = null; save(); listeners.forEach(cb => cb(null)); },

    async myProfile() { return db.session ? { ...db.profiles[db.session.userId] } : null; },
    async updateProfile(p) {
      const id = me();
      if (p.phone && !/^\+?[0-9 ]{8,16}$/.test(p.phone)) fail('Enter a valid phone number.');
      Object.assign(db.profiles[id], p); save();
      return { ...db.profiles[id] };
    },

    async listLive(q: ListingQuery = {}) {
      await wait(80);
      const t = q.q?.trim().toLowerCase();
      return db.listings.filter(l => l.status === 'live'
        && (!q.kind || l.kind === q.kind)
        && (!q.region || l.region === q.region)
        && (!q.sleeps || q.kind !== 'caravan' || (l.sleeps || 0) >= q.sleeps)
        && (!q.maxRate || l.rate <= q.maxRate)
        && (!q.amenities?.length || q.amenities.every(a => l.amenities.includes(a)))
        && (!t || [l.title, l.place, l.region].some(x => x.toLowerCase().includes(t))))
        .sort((a, b) => Number(a.is_sample) - Number(b.is_sample) || b.created_at.localeCompare(a.created_at))
        .map(withPhotos);
    },
    async getListing(id) {
      const l = listingOf(id);
      if (!l) return null;
      const uid = db.session?.userId;
      if (l.status !== 'live' && l.host_id !== uid && !isAdmin()) return null;
      return withPhotos(l);
    },
    async unavailableDays(lid) {
      const out = new Set(db.blocked.filter(d => d.listing_id === lid).map(d => d.day));
      for (const b of db.bookings) if (b.listing_id === lid && b.status === 'accepted') for (let d = b.start_date; d < b.end_date; d = addDays(d, 1)) out.add(d);
      return [...out];
    },
    async reviews(lid) {
      return db.reviews.filter(r => r.listing_id === lid).map(r => ({ ...r, author_name: db.profiles[r.author_id]?.full_name.split(' ')[0] || 'Traveller' })).sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async myListings() { const id = me(); return db.listings.filter(l => l.host_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(withPhotos); },
    async saveListing(d) {
      const id = me();
      if (!d.title || d.title.trim().length < 3) fail('Give your listing a name (at least 3 letters).');
      if (!d.rate || d.rate < 300) fail('Set a nightly price of at least ₹300.');
      if (d.kind === 'caravan' && (!d.sleeps || !d.caravan_type || !d.use_modes?.length)) fail('Add the caravan type, how many it sleeps and how guests get it.');
      if (d.kind === 'park' && (!d.spots || !d.place_kind)) fail('Add the kind of place and how many pitches it has.');
      if (d.id) {
        const l = listingOf(d.id) || fail('Listing not found.');
        if (l.host_id !== id && !isAdmin()) fail('You are not allowed to do that.');
        const { status, ...rest } = d;
        Object.assign(l, rest, { updated_at: now() });
        if (status && status !== l.status) await this.setListingStatus(l.id, status);
        save(); return withPhotos(l);
      }
      const l: Listing = {
        id: uuid(), host_id: id, kind: d.kind, title: d.title!, summary: d.summary || '', region: d.region || '', place: d.place || '', lat: d.lat ?? null, lng: d.lng ?? null,
        rate: d.rate!, caravan_type: d.caravan_type ?? null, sleeps: d.sleeps ?? null, gearbox: d.gearbox ?? null, fuel: d.fuel ?? null, drive: d.drive ?? null,
        use_modes: d.use_modes || [], features: d.features || [], deposit: d.deposit || 0, place_kind: d.place_kind ?? null, amenities: d.amenities || [], spots: d.spots ?? null,
        status: d.status === 'submitted' ? 'submitted' : 'draft', review_note: null, is_sample: false, rating: null, review_count: 0, created_at: now(), updated_at: now(), photos: [],
      };
      db.listings.push(l); db.profiles[id].is_host = true; save();
      return withPhotos(l);
    },
    async setListingStatus(lid, status) {
      const l = listingOf(lid) || fail('Listing not found.');
      if (l.host_id !== me() && !isAdmin()) fail('You are not allowed to do that.');
      const ok = (['draft', 'rejected'].includes(l.status) && status === 'submitted') || (l.status === 'submitted' && status === 'draft')
        || (l.status === 'live' && status === 'paused') || (l.status === 'paused' && (status === 'live' || status === 'draft'));
      if (!ok) fail(`Listing status cannot change from ${l.status} to ${status}`);
      l.status = status; l.updated_at = now(); save();
    },
    async deleteListing(lid) {
      const l = listingOf(lid) || fail('Listing not found.');
      if (l.host_id !== me() || !['draft', 'rejected'].includes(l.status)) fail('Only drafts can be deleted. Pause a live listing instead.');
      db.listings = db.listings.filter(x => x.id !== lid); db.photos = db.photos.filter(p => p.listing_id !== lid); save();
    },
    async uploadPhoto(lid, file, position) {
      const l = listingOf(lid) || fail('Listing not found.');
      if (l.host_id !== me()) fail('You are not allowed to do that.');
      const url = await blobToDataUrl(await shrinkImage(file, 900, 0.7));
      db.photos.push({ id: uuid(), listing_id: lid, path: 'demo', url, position, credit: null }); save();
    },
    async deletePhoto(pid) { db.photos = db.photos.filter(p => p.id !== pid); save(); },
    async blockedDays(lid) { return db.blocked.filter(d => d.listing_id === lid).map(d => d.day); },
    async setBlocked(lid, day, blocked) {
      const l = listingOf(lid) || fail('Listing not found.');
      if (l.host_id !== me()) fail('Only the host can block dates.');
      db.blocked = db.blocked.filter(d => !(d.listing_id === lid && d.day === day));
      if (blocked) db.blocked.push({ listing_id: lid, day });
      save();
    },

    async requestBooking(r) {
      const id = me(); await wait(300);
      const l = listingOf(r.listing_id);
      if (!l || l.status !== 'live') fail('This listing is not taking bookings');
      if (l!.host_id === id) fail('You cannot book your own listing');
      if (r.start_date < today()) fail('Start date is in the past');
      if (r.end_date <= r.start_date || nightsBetween(r.start_date, r.end_date) > 60) fail('Pick a check-out after check-in (60 nights at most).');
      if (l!.kind === 'caravan' && r.guests > (l!.sleeps || 0)) fail(`This caravan sleeps ${l!.sleeps}`);
      if (taken(r.listing_id, r.start_date, r.end_date)) fail('Those dates are not available');
      const b: Booking = {
        id: uuid(), ref: 'TCT-' + Math.random().toString(36).slice(2, 8).toUpperCase(), listing_id: r.listing_id, traveller_id: id, host_id: l!.host_id,
        start_date: r.start_date, end_date: r.end_date, guests: r.guests, mode: r.mode, deliver_to: r.deliver_to, cancel_policy: r.cancel_policy, addons: r.addons,
        quote: r.quote, total: r.quote.total, message: r.message || null, status: 'requested', host_note: null, paid_at: null, created_at: now(),
      };
      db.bookings.push(b);
      // Sample listings have no real host: in the demo, Raw Expeditions accepts after a moment.
      if (l!.host_id === SAMPLE_HOST) setTimeout(() => { if (b.status === 'requested' && !taken(b.listing_id, b.start_date, b.end_date, b.id)) { b.status = 'accepted'; b.host_note = 'Sample host: pickup from 10 am at the base. Call when you are 30 minutes away.'; save(); } }, 4000);
      save(); return decorate(b);
    },
    async myTrips() { const id = me(); return db.bookings.filter(b => b.traveller_id === id).sort((a, b) => b.start_date.localeCompare(a.start_date)).map(decorate); },
    async hostRequests() { const id = me(); return db.bookings.filter(b => b.host_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(decorate); },
    async setBookingStatus(bid, status, note) {
      const id = me(), b = db.bookings.find(x => x.id === bid) || fail('Booking not found.');
      const host = b.host_id === id, trav = b.traveller_id === id;
      const ok = isAdmin() || (host && b.status === 'requested' && (status === 'accepted' || status === 'declined'))
        || (host && b.status === 'accepted' && status === 'completed' && b.end_date <= today())
        || (trav && (b.status === 'requested' || b.status === 'accepted') && status === 'cancelled');
      if (!ok) fail(`Booking cannot change from ${b.status} to ${status}`);
      if (status === 'accepted' && taken(b.listing_id, b.start_date, b.end_date, b.id)) fail('Those dates were just taken by another booking');
      b.status = status; if (note != null && host) b.host_note = note; save();
    },
    async markPaid(bid) {
      const b = db.bookings.find(x => x.id === bid) || fail('Booking not found.');
      if (b.host_id !== me() && !isAdmin()) fail('Only the host can record payment.');
      if (b.status !== 'accepted') fail('Accept the booking first.');
      b.paid_at = now(); save();
    },
    async addReview(bid, stars, likes, body) {
      const id = me(), b = db.bookings.find(x => x.id === bid) || fail('Booking not found.');
      if (b.traveller_id !== id || b.status !== 'completed') fail('You can review a trip after it is completed');
      if (db.reviews.some(r => r.booking_id === bid)) fail('You have already reviewed this trip.');
      db.reviews.push({ id: uuid(), booking_id: bid, listing_id: b.listing_id, author_id: id, stars, likes, body, created_at: now() });
      refreshRating(b.listing_id); save();
    },

    async queue() { if (!isAdmin()) fail('Admins only.'); return db.listings.filter(l => l.status === 'submitted').map(withPhotos); },
    async moderate(lid, status, note) {
      if (!isAdmin()) fail('Admins only.');
      const l = listingOf(lid) || fail('Listing not found.');
      l.status = status; l.review_note = note ?? null; l.updated_at = now(); save();
    },
    async allBookings() { if (!isAdmin()) fail('Admins only.'); return db.bookings.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).map(decorate); },

    async joinWaitlist(w) { if (!w.email && !w.phone) fail('Add an email or phone number.'); db.waitlist.push({ ...w, at: now() }); save(); },
    async submitSurvey(a) { db.survey.push({ answers: a, at: now() }); save(); },
  };
}

export function resetDemo() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } location.reload(); }
