// One data interface, two implementations:
//  - Supabase (real accounts, listings and bookings) when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set
//  - Demo (sample data kept in this browser) otherwise, so the app can be tried before the backend exists
import type { Booking, BookingRequest, BookingStatus, Listing, ListingDraft, ListingStatus, Profile, Review, Session } from './types';

export interface ListingQuery { kind?: 'caravan' | 'park'; q?: string; region?: string; sleeps?: number; maxRate?: number; amenities?: string[] }

export interface Api {
  mode: 'supabase' | 'demo';
  // auth (email one-time code)
  getSession(): Promise<Session | null>;
  onAuthChange(cb: (s: Session | null) => void): () => void;
  sendCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<Session>;
  signOut(): Promise<void>;
  // profile
  myProfile(): Promise<Profile | null>;
  updateProfile(p: Partial<Pick<Profile, 'full_name' | 'phone' | 'city'>>): Promise<Profile>;
  // browsing
  listLive(q?: ListingQuery): Promise<Listing[]>;
  getListing(id: string): Promise<Listing | null>;
  unavailableDays(listingId: string): Promise<string[]>;
  reviews(listingId: string): Promise<Review[]>;
  // hosting
  myListings(): Promise<Listing[]>;
  saveListing(d: ListingDraft): Promise<Listing>;
  setListingStatus(id: string, status: ListingStatus): Promise<void>;
  deleteListing(id: string): Promise<void>;
  uploadPhoto(listingId: string, file: File, position: number): Promise<void>;
  deletePhoto(photoId: string): Promise<void>;
  blockedDays(listingId: string): Promise<string[]>;
  setBlocked(listingId: string, day: string, blocked: boolean): Promise<void>;
  // bookings
  requestBooking(r: BookingRequest): Promise<Booking>;
  myTrips(): Promise<Booking[]>;
  hostRequests(): Promise<Booking[]>;
  setBookingStatus(id: string, status: BookingStatus, note?: string): Promise<void>;
  markPaid(id: string): Promise<void>;
  addReview(bookingId: string, stars: number, likes: string[], body: string): Promise<void>;
  // admin
  queue(): Promise<Listing[]>;
  moderate(id: string, status: 'live' | 'rejected' | 'paused', note?: string): Promise<void>;
  allBookings(): Promise<Booking[]>;
  // awareness
  joinWaitlist(w: { email?: string; phone?: string; role: string; city?: string }): Promise<void>;
  submitSurvey(answers: Record<string, unknown>): Promise<void>;
}

// Errors from the database are written for people already (see the migration); this tidies the rest.
export function friendly(e: unknown): string {
  const m = (e as any)?.message || String(e);
  if (/Token has expired|invalid.*otp|Invalid login|token.*invalid/i.test(m)) return 'That code is wrong or has expired. Ask for a new one.';
  if (/rate limit|too many/i.test(m)) return 'Too many tries. Please wait a minute and try again.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'No connection. Check your internet and try again.';
  if (/duplicate key.*reviews/i.test(m)) return 'You have already reviewed this trip.';
  if (/row-level security|permission denied/i.test(m)) return 'You are not allowed to do that.';
  return m.replace(/^.*?ERROR:\s*/, '');
}

import { createDemoApi } from './api-demo';
import { createSupabaseApi } from './api-supabase';

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const api: Api = url && key ? createSupabaseApi(url, key) : createDemoApi();
