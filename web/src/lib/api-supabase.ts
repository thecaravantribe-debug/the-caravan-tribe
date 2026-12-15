// Real backend: Supabase Postgres + Auth + Storage. All access rules live in the database
// (supabase/migrations), so this file only shapes requests and results.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Api, ListingQuery } from './api';
import type { Booking, Listing, Photo, Profile, Review } from './types';
import { shrinkImage } from './images';

const BUCKET = 'listing-photos';
const LISTING_COLS = '*, photos:listing_photos(id, listing_id, path, position, credit)';
const EDITABLE = ['kind', 'title', 'summary', 'region', 'place', 'lat', 'lng', 'rate', 'caravan_type', 'sleeps', 'gearbox', 'fuel', 'drive', 'use_modes', 'features', 'deposit', 'place_kind', 'amenities', 'spots', 'status'] as const;

export function createSupabaseApi(url: string, key: string): Api {
  const sb: SupabaseClient = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

  const must = <T>(r: { data: T; error: any }): T => { if (r.error) throw r.error; return r.data; };
  const uid = async () => { const { data } = await sb.auth.getSession(); const id = data.session?.user.id; if (!id) throw new Error('Please sign in first.'); return id; };
  const photoUrl = (path: string) => (/^https?:\/\//.test(path) ? path : sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
  const shapeListing = (row: any): Listing => ({
    ...row,
    rating: row.rating == null ? null : Number(row.rating),
    photos: ((row.photos || []) as Photo[]).map(p => ({ ...p, url: photoUrl(p.path) })).sort((a, b) => a.position - b.position),
  });
  const withHostNames = async (ls: Listing[]) => {
    const ids = [...new Set(ls.map(l => l.host_id))];
    if (!ids.length) return ls;
    const cards = must(await sb.from('host_cards').select('id, first_name').in('id', ids)) as { id: string; first_name: string }[];
    const m = new Map(cards.map(c => [c.id, c.first_name]));
    return ls.map(l => ({ ...l, host_name: l.is_sample ? 'Raw Expeditions' : m.get(l.host_id) }));
  };
  const BOOKING_COLS = '*, listing:listings!bookings_listing_id_fkey(id, title, kind, place, photos:listing_photos(id, listing_id, path, position, credit))';
  const shapeBooking = (b: any): Booking => ({ ...b, listing: b.listing ? shapeListing(b.listing) : undefined });

  return {
    mode: 'supabase',

    async getSession() {
      const { data } = await sb.auth.getSession();
      const u = data.session?.user;
      return u ? { userId: u.id, email: u.email ?? null } : null;
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s?.user ? { userId: s.user.id, email: s.user.email ?? null } : null));
      return () => data.subscription.unsubscribe();
    },
    async sendCode(email) {
      // The email carries a 6-digit code (custom template) or a sign-in link (Supabase's default template).
      // The link brings people back to this page; in the Android app it opens the website instead.
      const native = !!(window as any).Capacitor?.isNativePlatform?.();
      const back = native ? undefined : location.origin + location.pathname;
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: back } });
      if (error) throw error;
    },
    async verifyCode(email, code) {
      const { data, error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' });
      if (error) throw error;
      return { userId: data.user!.id, email: data.user!.email ?? null };
    },
    async signOut() { await sb.auth.signOut(); },

    async myProfile() {
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
      return must(await sb.from('profiles').select('*').eq('id', data.session.user.id).maybeSingle());
    },
    async updateProfile(p) {
      const id = await uid();
      return must(await sb.from('profiles').update(p).eq('id', id).select('*').single()) as Profile;
    },

    async listLive(q: ListingQuery = {}) {
      let r = sb.from('listings').select(LISTING_COLS).eq('status', 'live');
      if (q.kind) r = r.eq('kind', q.kind);
      if (q.region) r = r.eq('region', q.region);
      if (q.sleeps && q.kind === 'caravan') r = r.gte('sleeps', q.sleeps);
      if (q.maxRate) r = r.lte('rate', q.maxRate);
      if (q.amenities?.length) r = r.contains('amenities', q.amenities);
      if (q.q?.trim()) {
        const t = q.q.trim().replace(/[%,()]/g, ' ');
        r = r.or(`title.ilike.%${t}%,place.ilike.%${t}%,region.ilike.%${t}%`);
      }
      const rows = must(await r.order('is_sample', { ascending: true }).order('created_at', { ascending: false }).limit(200));
      return withHostNames((rows || []).map(shapeListing));
    },
    async getListing(id) {
      const row = must(await sb.from('listings').select(LISTING_COLS).eq('id', id).maybeSingle());
      return row ? (await withHostNames([shapeListing(row)]))[0] : null;
    },
    async unavailableDays(listingId) {
      const rows = must(await sb.from('unavailable_days').select('day').eq('listing_id', listingId)) as { day: string }[];
      return rows.map(r => r.day);
    },
    async reviews(listingId) {
      return must(await sb.from('review_cards').select('*').eq('listing_id', listingId).order('created_at', { ascending: false }).limit(50)) as Review[];
    },

    async myListings() {
      const id = await uid();
      return (must(await sb.from('listings').select(LISTING_COLS).eq('host_id', id).order('created_at', { ascending: false })) || []).map(shapeListing);
    },
    async saveListing(d) {
      const id = await uid();
      const row: Record<string, unknown> = {};
      for (const k of EDITABLE) if (k in d) row[k] = (d as any)[k];
      const saved = d.id
        ? must(await sb.from('listings').update(row).eq('id', d.id).select(LISTING_COLS).single())
        : must(await sb.from('listings').insert({ ...row, host_id: id }).select(LISTING_COLS).single());
      return shapeListing(saved);
    },
    async setListingStatus(id, status) { must(await sb.from('listings').update({ status }).eq('id', id).select('id')); },
    async deleteListing(id) {
      const photos = must(await sb.from('listing_photos').select('path').eq('listing_id', id)) as { path: string }[];
      must(await sb.from('listings').delete().eq('id', id));
      const own = photos.map(p => p.path).filter(p => !/^https?:/.test(p));
      if (own.length) await sb.storage.from(BUCKET).remove(own);
    },
    async uploadPhoto(listingId, file, position) {
      const id = await uid();
      const blob = await shrinkImage(file);
      const path = `${id}/${listingId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const up = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (up.error) throw up.error;
      must(await sb.from('listing_photos').insert({ listing_id: listingId, path, position }));
    },
    async deletePhoto(photoId) {
      const row = must(await sb.from('listing_photos').delete().eq('id', photoId).select('path').single()) as { path: string };
      if (row && !/^https?:/.test(row.path)) await sb.storage.from(BUCKET).remove([row.path]);
    },
    async blockedDays(listingId) {
      return (must(await sb.from('blocked_dates').select('day').eq('listing_id', listingId)) as { day: string }[]).map(r => r.day);
    },
    async setBlocked(listingId, day, blocked) {
      if (blocked) must(await sb.from('blocked_dates').upsert({ listing_id: listingId, day }));
      else must(await sb.from('blocked_dates').delete().eq('listing_id', listingId).eq('day', day));
    },

    async requestBooking(r) {
      const id = await uid();
      const listing = must(await sb.from('listings').select('host_id').eq('id', r.listing_id).single()) as { host_id: string };
      const row = { ...r, traveller_id: id, host_id: listing.host_id, total: r.quote.total, message: r.message || null };
      return shapeBooking(must(await sb.from('bookings').insert(row).select(BOOKING_COLS).single()));
    },
    async myTrips() {
      const id = await uid();
      const rows = (must(await sb.from('bookings').select(BOOKING_COLS + ', host:profiles!bookings_host_id_fkey(full_name, phone)').eq('traveller_id', id).order('start_date', { ascending: false })) || []) as any[];
      const reviewed = rows.length ? (must(await sb.from('reviews').select('booking_id').in('booking_id', rows.map(b => b.id))) as { booking_id: string }[]) : [];
      const done = new Set(reviewed.map(r => r.booking_id));
      return rows.map(b => ({ ...shapeBooking(b), reviewed: done.has(b.id) }));
    },
    async hostRequests() {
      const id = await uid();
      const rows = must(await sb.from('bookings').select(BOOKING_COLS + ', traveller:profiles!bookings_traveller_id_fkey(full_name, phone, city)').eq('host_id', id).order('created_at', { ascending: false })) || [];
      return (rows as any[]).map(shapeBooking);
    },
    async setBookingStatus(id, status, note) {
      const patch: Record<string, unknown> = { status };
      if (note != null) patch.host_note = note;
      must(await sb.from('bookings').update(patch).eq('id', id).select('id'));
    },
    async markPaid(id) { must(await sb.from('bookings').update({ paid_at: new Date().toISOString() }).eq('id', id).select('id')); },
    async addReview(bookingId, stars, likes, body) {
      const id = await uid();
      const b = must(await sb.from('bookings').select('listing_id').eq('id', bookingId).single()) as { listing_id: string };
      must(await sb.from('reviews').insert({ booking_id: bookingId, listing_id: b.listing_id, author_id: id, stars, likes, body }));
    },

    async queue() {
      return withHostNames((must(await sb.from('listings').select(LISTING_COLS).eq('status', 'submitted').order('updated_at')) || []).map(shapeListing));
    },
    async moderate(id, status, note) {
      must(await sb.from('listings').update({ status, review_note: note ?? null }).eq('id', id).select('id'));
    },
    async allBookings() {
      return ((must(await sb.from('bookings').select(BOOKING_COLS).order('created_at', { ascending: false }).limit(200)) || []) as any[]).map(shapeBooking);
    },

    async joinWaitlist(w) { must(await sb.from('waitlist').insert(w)); },
    async submitSurvey(answers) { must(await sb.from('survey_responses').insert({ answers })); },
  };
}
