// Shapes shared by the app and both data adapters (Supabase and the in-browser demo).
export type Kind = 'caravan' | 'park';
export type ListingStatus = 'draft' | 'submitted' | 'live' | 'paused' | 'rejected';
export type BookingStatus = 'requested' | 'accepted' | 'declined' | 'cancelled' | 'completed';
export type UseMode = 'self_drive' | 'delivered';
export type CancelPolicy = 'flex' | 'standard' | 'nonref';

export interface Photo {
  id: string;
  listing_id: string;
  path: string;        // storage path, or a full https URL for sample photos
  url: string;         // ready-to-use URL
  position: number;
  credit: string | null;
}

export interface Listing {
  id: string;
  host_id: string;
  kind: Kind;
  title: string;
  summary: string;
  region: string;
  place: string;
  lat: number | null;
  lng: number | null;
  rate: number;
  caravan_type: string | null;
  sleeps: number | null;
  gearbox: string | null;
  fuel: string | null;
  drive: string | null;
  use_modes: UseMode[];
  features: string[];
  deposit: number;
  place_kind: string | null;
  amenities: string[];
  spots: number | null;
  status: ListingStatus;
  review_note: string | null;
  is_sample: boolean;
  rating: number | null;
  review_count: number;
  created_at: string;
  updated_at: string;
  photos: Photo[];
  host_name?: string;   // first name, from host_cards
}

export type ListingDraft = Partial<Omit<Listing, 'id' | 'host_id' | 'photos' | 'rating' | 'review_count' | 'created_at' | 'updated_at' | 'is_sample' | 'review_note'>> & { id?: string; kind: Kind };

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  city: string | null;
  is_host: boolean;
  is_admin: boolean;
}

export interface Booking {
  id: string;
  ref: string;
  listing_id: string;
  traveller_id: string;
  host_id: string;
  start_date: string;   // YYYY-MM-DD, check-in
  end_date: string;     // YYYY-MM-DD, check-out
  guests: number;
  mode: UseMode | null;
  deliver_to: string | null;
  cancel_policy: CancelPolicy;
  addons: string[];
  quote: { lines: [string, number][]; total: number };
  total: number;
  message: string | null;
  status: BookingStatus;
  host_note: string | null;
  paid_at: string | null;
  created_at: string;
  listing?: Pick<Listing, 'id' | 'title' | 'kind' | 'place' | 'photos'>;
  traveller?: Pick<Profile, 'full_name' | 'phone' | 'city'> | null;
  host?: Pick<Profile, 'full_name' | 'phone'> | null;
  reviewed?: boolean;
}

export interface BookingRequest {
  listing_id: string;
  start_date: string;
  end_date: string;
  guests: number;
  mode: UseMode | null;
  deliver_to: string | null;
  cancel_policy: CancelPolicy;
  addons: string[];
  message: string;
  quote: { lines: [string, number][]; total: number };
}

export interface Review {
  id: string;
  booking_id: string;
  listing_id: string;
  author_id: string;
  stars: number;
  likes: string[];
  body: string;
  created_at: string;
  author_name?: string;
}

export interface Session { userId: string; email: string | null }
