// The hand-drawn icon set, illustrated scenes and Raw Expeditions seals from the prototype,
// wrapped for React. The originals build SVG strings; we render them as trusted markup (no user data goes in).
import '../legacy/art.js';
import '../legacy/data.js';
import type { CSSProperties } from 'react';
import type { Kind, Listing } from './types';

type Art = {
  icon(name: string, size?: number, extra?: string): string;
  scene(kind: string, seed: string, opts?: Record<string, unknown>): string;
  padav(size: number): string;
  compassRing(size: number): string;
  seal(label: string, size: number, opts?: { top?: string; bottom?: string }): string;
  logo(size: number, light?: boolean): string;
  data: any;
};
export const TCT = (window as any).TCT as Art;
export const SAMPLE = TCT.data;

const html = (s: string) => ({ __html: s });

export function Icon({ name, size = 20, extra, style }: { name: string; size?: number; extra?: string; style?: CSSProperties }) {
  return <span style={{ display: 'inline-flex', ...style }} aria-hidden="true" dangerouslySetInnerHTML={html(TCT.icon(name, size, extra))} />;
}
export function Seal({ label, size, bottom, className }: { label: string; size: number; bottom?: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={html(TCT.seal(label, size, bottom ? { bottom } : undefined))} />;
}
export function Logo({ size = 32, light }: { size?: number; light?: boolean }) {
  return <span style={{ display: 'contents' }} dangerouslySetInnerHTML={html(TCT.logo(size, light))} />;
}
export function Glyph({ size = 18 }: { size?: number }) {
  return <span className="glyph" dangerouslySetInnerHTML={html(TCT.padav(size))} />;
}
export function CompassRing({ size = 52 }: { size?: number }) {
  return <span dangerouslySetInnerHTML={html(TCT.compassRing(size))} />;
}

// Which illustrated scene suits a place.
export function sceneFor(l: Pick<Listing, 'region' | 'place' | 'kind'>): string {
  const s = `${l.region} ${l.place}`.toLowerCase();
  if (/kutch|rann|dhordo/.test(s)) return 'salt';
  if (/jaisalmer|thar|rajasthan|bikaner|jodhpur/.test(s)) return 'desert';
  if (/goa|konkan|kerala|coast|beach|gokarna|pondicherry|andaman/.test(s)) return 'coast';
  if (/karnataka|coorg|kodagu|rishikesh|uttarakhand|forest|jim corbett|wayanad|munnar/.test(s)) return 'forest';
  return 'mountain';
}
export function bodyFor(caravanType: string | null | undefined): string {
  if (caravanType === 'Trailer') return 'trailer';
  if (caravanType === 'Motorhome' || caravanType === 'Luxury') return 'motorhome';
  return 'campervan';
}

// Picture: the illustration always renders; the listing's first photo fades in on top when it loads.
export function Pic({ listing, h = 220, credit, eager, w = 900, sizes }: {
  listing: Pick<Listing, 'id' | 'kind' | 'region' | 'place' | 'caravan_type' | 'title' | 'photos' | 'is_sample'>;
  h?: number; credit?: boolean; eager?: boolean; w?: number; sizes?: string;
}) {
  const opts: Record<string, unknown> = { h, label: listing.title };
  if (listing.kind === 'caravan') opts.vehicle = bodyFor(listing.caravan_type);
  const svg = TCT.scene(sceneFor(listing), listing.id, opts);
  const ph = listing.photos?.[0];
  if (!ph) return <span className="pic" dangerouslySetInnerHTML={html(svg)} />;
  const isUnsplash = ph.url.includes('images.unsplash.com');
  const u = (width: number) => (isUnsplash ? `${ph.url}?auto=format&fit=crop&w=${width}&q=72` : ph.url);
  return (
    <span className="pic">
      <span style={{ display: 'contents' }} dangerouslySetInnerHTML={html(svg)} />
      <img className="ph" src={u(w)} srcSet={isUnsplash ? `${u(Math.round(w / 2))} ${Math.round(w / 2)}w, ${u(w)} ${w}w, ${u(w * 2)} ${w * 2}w` : undefined}
        sizes={sizes || (w > 400 ? '(min-width: 901px) 50vw, 100vw' : '120px')} alt={listing.title}
        loading={eager ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer"
        onLoad={e => e.currentTarget.classList.add('in')}
        onError={e => { const img = e.currentTarget; img.nextElementSibling?.remove(); img.remove(); }} />
      {credit && ph.credit && <span className="ph-credit">{listing.is_sample ? 'Sample photo · ' : ''}{ph.credit}</span>}
    </span>
  );
}

export function SceneOnly({ kind, seed, h = 300, vehicle, tribe }: { kind: string; seed: string; h?: number; vehicle?: string; tribe?: boolean }) {
  return <span className="pic" dangerouslySetInnerHTML={html(TCT.scene(kind, seed, { h, vehicle, tribe }))} />;
}

// ---------- catalog ----------
export const AMENITY_ICON: Record<string, string> = SAMPLE.amenityIcon;
export const AMENITIES = Object.keys(AMENITY_ICON);
export const REGIONS: string[] = ['Himachal', 'Ladakh', 'Uttarakhand', 'Rajasthan & Gujarat', 'Goa & Konkan', 'Karnataka', 'Kerala', 'Tamil Nadu', 'North East', 'Other'];
export const CARAVAN_TYPES = ['Campervan', 'Motorhome', 'Trailer', 'Luxury', 'Budget'];
export const PLACE_KINDS = ['Established caravan park', 'Private land', 'Resort / campsite', 'Farm', 'Government / forest site', 'Open campsite'];
export const FEATURE_IDEAS = ['Diesel heater', 'Hot water', 'Solar panels', 'Lithium battery', 'Kitchenette', 'Fridge', 'Chemical toilet', 'Shower', 'Awning', 'Bike rack', 'Snow chains', 'Air conditioning', 'Inverter', 'Water tank'];
export const KIND_LABEL: Record<Kind, string> = { caravan: 'Caravan', park: 'Park' };

export interface Route { id: string; name: string; scene: string; days: number; km: number; level: string; season: string; from: string; caravan: string; parks: string[]; stops: string[]; blurb: string }
export const ROUTES: Route[] = SAMPLE.routes;
