import { describe, expect, it } from 'vitest';
import { addDays, nightsBetween, quote, rangeDays, shortDate } from './pricing';

const van = { kind: 'caravan' as const, title: 'Spiti Nomad', rate: 9500 };
const park = { kind: 'park' as const, title: 'Bir Meadow Camp', rate: 1200 };

describe('quote', () => {
  it('adds the 7% Tribe fee and 18% GST on the fee', () => {
    const q = quote({ listing: van, nights: 4 });
    // 38,000 + 2,660 + 479 = 41,139 (the same total the prototype showed)
    expect(q.lines.map(l => l[1])).toEqual([38000, 2660, 479]);
    expect(q.total).toBe(41139);
  });
  it('charges the park pitch and delivery when the caravan is delivered', () => {
    const q = quote({ listing: van, nights: 2, mode: 'delivered', deliverTo: park });
    const stay = 19000 + 2400 + 2500;
    expect(q.total).toBe(stay + Math.round(stay * 0.07) + Math.round(Math.round(stay * 0.07) * 0.18));
  });
  it('ignores delivery for self drive', () => {
    expect(quote({ listing: van, nights: 2, mode: 'self_drive', deliverTo: park }).lines).toHaveLength(3);
  });
  it('applies cancellation tiers to the stay only, not to the fee base', () => {
    const base = quote({ listing: park, nights: 3 });
    const flex = quote({ listing: park, nights: 3, cancel: 'flex' });
    const nonref = quote({ listing: park, nights: 3, cancel: 'nonref' });
    expect(flex.total - base.total).toBe(Math.round(3600 * 0.08));
    expect(base.total - nonref.total).toBe(Math.round(3600 * 0.1));
  });
  it('adds only the extras that were ticked and that apply', () => {
    const q = quote({ listing: park, nights: 2, addons: ['kit', 'bedding', 'cover'] });
    expect(q.lines.some(l => l[0].startsWith('Camping kit'))).toBe(true);
    expect(q.lines.some(l => l[0].startsWith('Bedding'))).toBe(false); // caravan only
    const v = quote({ listing: van, nights: 3, addons: ['cover'] });
    expect(v.lines.find(l => l[0].startsWith('Extra damage'))?.[1]).toBe(1350);
  });
  it('never charges for zero nights', () => {
    expect(quote({ listing: van, nights: 0 }).nights).toBe(1);
  });
});

describe('dates', () => {
  it('counts nights and walks days across month ends', () => {
    expect(nightsBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(rangeDays('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
    expect(shortDate('2026-12-05')).toBe('5 Dec');
  });
});
