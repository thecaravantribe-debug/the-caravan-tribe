// All-in pricing. The traveller sees one total that already includes the Tribe fee and GST
// (India's 2023 dark-pattern guidelines forbid drip pricing). The deposit is shown separately: it is refundable.
import type { CancelPolicy, Listing } from './types';

export const FEES = { service: 0.07, gst: 0.18, delivery: 2500 } as const;

export interface Addon { id: string; label: string; price: number; caravanOnly: boolean; perNight: boolean }
export const ADDONS: Addon[] = [
  { id: 'kit', label: 'Camping kit: chairs, table, stove', price: 800, caravanOnly: false, perNight: false },
  { id: 'bedding', label: 'Bedding and towels', price: 600, caravanOnly: true, perNight: false },
  { id: 'cover', label: 'Extra damage cover (₹5,00,000 limit)', price: 450, caravanOnly: true, perNight: true },
];

export const CANCEL: Record<CancelPolicy, { label: string; delta: string; describe: (start: string) => string }> = {
  flex: { label: 'Flexible', delta: '+8%', describe: s => `Full refund until ${shortDate(addDays(s, -2))}. 50% after.` },
  standard: { label: 'Standard', delta: 'Included', describe: s => `Full refund until ${shortDate(addDays(s, -7))}. 50% until ${shortDate(addDays(s, -2))}.` },
  nonref: { label: 'Non-refundable', delta: '−10%', describe: () => 'No refund after the host accepts. One free date change.' },
};

export interface QuoteInput {
  listing: Pick<Listing, 'kind' | 'title' | 'rate'>;
  nights: number;
  mode?: 'self_drive' | 'delivered' | null;
  deliverTo?: Pick<Listing, 'title' | 'rate'> | null;
  cancel?: CancelPolicy;
  addons?: string[];
}
export interface Quote { lines: [string, number][]; total: number; nights: number }

const round = (n: number) => Math.round(n);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function quote(q: QuoteInput): Quote {
  const n = Math.max(1, Math.floor(q.nights || 1));
  const lines: [string, number][] = [];
  if (q.listing.kind === 'caravan') {
    lines.push([`${q.listing.title} · ${plural(n, 'night')} × ${inr(q.listing.rate)}`, q.listing.rate * n]);
    if (q.mode === 'delivered' && q.deliverTo) {
      lines.push([`${q.deliverTo.title} pitch · ${plural(n, 'night')} × ${inr(q.deliverTo.rate)}`, q.deliverTo.rate * n]);
      lines.push(['Delivery, setup and hookup', FEES.delivery]);
    }
  } else {
    lines.push([`${q.listing.title} pitch · ${plural(n, 'night')} × ${inr(q.listing.rate)}`, q.listing.rate * n]);
  }
  const stay = lines.reduce((a, l) => a + l[1], 0);
  if (q.cancel === 'flex') lines.push(['Flexible cancellation (+8%)', round(stay * 0.08)]);
  if (q.cancel === 'nonref') lines.push(['Non-refundable saving (−10%)', -round(stay * 0.1)]);
  for (const a of ADDONS) {
    if (!q.addons?.includes(a.id) || (a.caravanOnly && q.listing.kind !== 'caravan')) continue;
    lines.push([a.label + (a.perNight ? ` · ${plural(n, 'night')}` : ''), a.price * (a.perNight ? n : 1)]);
  }
  const fee = round(stay * FEES.service);
  const gst = round(fee * FEES.gst);
  lines.push(['Tribe service fee (7%)', fee]);
  lines.push(['GST on service fee (18%)', gst]);
  return { lines, total: lines.reduce((a, l) => a + l[1], 0), nights: n };
}

// ---------- formatting and dates (all dates are local calendar days as YYYY-MM-DD) ----------
export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function parseDay(s: string) { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
export function fmtDay(d: Date) { return d.toISOString().slice(0, 10); }
export function addDays(s: string, n: number) { const d = parseDay(s); d.setUTCDate(d.getUTCDate() + n); return fmtDay(d); }
export function nightsBetween(a: string, b: string) { return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400000); }
export function shortDate(s: string) { const d = parseDay(s); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; }
export function longDate(s: string) { const d = parseDay(s); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
export function today() { const d = new Date(); return fmtDay(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))); }
export function rangeDays(start: string, end: string) { const out: string[] = []; for (let d = start; d < end; d = addDays(d, 1)) out.push(d); return out; }
