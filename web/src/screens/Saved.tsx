import { href, useLoad } from '../lib/app';
import { api } from '../lib/api';
import { useSaved } from '../lib/prefs';
import { AppBar, Empty, ListingCard, SkeletonCards } from '../components/ui';

// Saved listings are kept on this device, so they work without signing in.
export function Saved() {
  const ids = useSaved();
  const { data, loading } = useLoad(async () => (await Promise.all(ids.map(id => api.getListing(id).catch(() => null)))).filter(Boolean), [ids.join()]);
  const list = (data || []).filter(l => l && l.status === 'live');
  return (
    <>
      <AppBar title="Saved" backTo={false} />
      {loading && !data ? <div className="list"><SkeletonCards n={2} /></div>
        : list.length ? <><p className="result-count">{list.length} saved on this device</p><div className="list">{list.map(l => <ListingCard key={l!.id} l={l!} />)}</div></>
        : <div className="pad"><Empty icon="star" action={<a className="btn primary" href={href('explore')}>Explore caravans</a>}><p>Tap the heart on any caravan or park to keep it here.</p></Empty></div>}
    </>
  );
}
