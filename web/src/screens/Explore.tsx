import { useEffect, useRef, useState } from 'react';
import { AMENITIES, AMENITY_ICON, Glyph, Icon, REGIONS } from '../lib/art';
import { go, useLoad, type Route } from '../lib/app';
import { api } from '../lib/api';
import { Empty, ErrorBox, ListingCard, Sheet, SkeletonCards } from '../components/ui';
import type { Kind } from '../lib/types';

export function Explore({ route }: { route: Route }) {
  const kind: Kind = route.query.get('kind') === 'park' ? 'park' : 'caravan';
  const [q, setQ] = useState(route.query.get('q') || '');
  const [debounced, setDebounced] = useState(q);
  const [region, setRegion] = useState(route.query.get('region') || '');
  const [sleeps, setSleeps] = useState(1);
  const [amen, setAmen] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (route.query.get('focus')) input.current?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 250); return () => clearTimeout(t); }, [q]);
  const { data, error, loading, reload } = useLoad(() => api.listLive({ kind, q: debounced, region: region || undefined, sleeps: sleeps > 1 ? sleeps : undefined, amenities: kind === 'park' ? amen : undefined }), [kind, debounced, region, sleeps, amen.join()]);
  const count = (region ? 1 : 0) + (sleeps > 1 && kind === 'caravan' ? 1 : 0) + (kind === 'park' ? amen.length : 0);
  const clear = () => { setRegion(''); setSleeps(1); setAmen([]); setQ(''); };

  return (
    <>
      <div className="explore-head">
        <div className="search-pill search">
          <Icon name="search" size={22} />
          <label className="sp-main"><span className="sr">Where to?</span>
            <input ref={input} type="search" enterKeyHint="search" value={q} placeholder="Where to? Try Spiti, Goa, Kutch" onChange={e => setQ(e.target.value)} />
            <small>{kind === 'caravan' ? 'Caravans' : 'Caravan parks'} across India{region ? ' · ' + region : ''}</small></label>
          <button className={'round filter-btn' + (count ? ' on' : '')} onClick={() => setOpen(o => !o)} aria-expanded={open} aria-label={'Filters' + (count ? `, ${count} on` : '')}>
            <Icon name="sliders" size={20} />{count ? <span className="dot-count">{count}</span> : null}
          </button>
        </div>
        <div className="seg seg2" role="tablist">
          {([['caravan', 'Caravans', 'caravan'], ['park', 'Parks', 'land']] as const).map(([k, l, ic]) => (
            <button key={k} role="tab" aria-selected={kind === k} onClick={() => go('explore' + (k === 'park' ? '?kind=park' : ''))}><Icon name={ic} size={24} />{l}</button>
          ))}
        </div>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Filters"
        footer={<><button className="btn ghost" onClick={clear}>Clear all</button><button className="btn primary" onClick={() => setOpen(false)}>{data ? `Show ${data.length} ${data.length === 1 ? 'place' : 'places'}` : 'Show results'}</button></>}>
<label className="field"><span>Region</span>
            <select value={region} onChange={e => setRegion(e.target.value)}><option value="">All India</option>{REGIONS.map(r => <option key={r}>{r}</option>)}</select></label>
          {kind === 'caravan' && (
            <div className="field"><span>Guests</span>
              <div className="stepper inline"><button className="icon-btn" onClick={() => setSleeps(s => Math.max(1, s - 1))} aria-label="Fewer"><Icon name="minus" size={18} /></button><b className="count">{sleeps}{sleeps > 1 ? '+' : ''}</b><button className="icon-btn" onClick={() => setSleeps(s => Math.min(8, s + 1))} aria-label="More"><Icon name="plus" size={18} /></button></div></div>
          )}
          {kind === 'park' && (
            <div className="field"><span>Must have</span>
              <div className="chips">{AMENITIES.map(a => (
                <button key={a} className={'chip' + (amen.includes(a) ? ' on' : '')} aria-pressed={amen.includes(a)} onClick={() => setAmen(x => (x.includes(a) ? x.filter(y => y !== a) : [...x, a]))}>
                  <Icon name={AMENITY_ICON[a]} size={14} />{a === 'Road access for big vehicles' ? 'Big-vehicle access' : a}</button>))}</div></div>
          )}
      </Sheet>

      {kind === 'park' && <div className="note"><Glyph size={18} /><p>India has very few proper caravan parks. Every park here is checked by Raw Expeditions for level ground, safe access and the hookups it lists before it goes live.</p></div>}

      {error ? <div className="pad-x"><ErrorBox msg={error} retry={reload} /></div>
        : loading && !data ? <div className="list"><SkeletonCards n={4} /></div>
        : <>{data!.length > 0 && <p className="result-count">{data!.length} {kind === 'caravan' ? (data!.length === 1 ? 'caravan' : 'caravans') : (data!.length === 1 ? 'park' : 'parks')}{region ? ' in ' + region : ''}{debounced ? ` matching "${debounced}"` : ''}</p>}
          <div className="list">
            {data!.length ? data!.map(l => <ListingCard key={l.id} l={l} />)
              : <Empty action={<button className="btn secondary" onClick={clear}>Clear search</button>}><p>Nothing matches yet. Try fewer filters or another place.</p></Empty>}
          </div></>}
    </>
  );
}
