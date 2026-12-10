import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, Logo, Seal } from '../lib/art';
import { go, href, useApp, type Route } from '../lib/app';
import { api } from '../lib/api';
import { haptic } from '../lib/prefs';
import { APK_URL, isAndroidBrowser, isIosBrowser } from '../lib/native';

const RAW_LOGO = './img/raw-expeditions-logo.png';
const initials = (name: string, email: string | null) =>
  (name.trim() ? name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) : (email || '?')[0]).toUpperCase();

// Which top-level section a route belongs to, for highlighting the nav.
function section(r: Route): string {
  const p = r.path[0] || '';
  if (p === 'explore' || p === 'l' || p === 'request') return r.query.get('kind') === 'park' || r.query.get('k') === 'park' ? 'parks' : 'explore';
  if (p === 'routes' || p === 'route') return 'routes';
  if (p === 'trips' || p === 'trip') return 'trips';
  if (p === 'host') return 'host';
  if (p === 'admin') return 'admin';
  if (p === 'profile') return 'profile';
  if (p === 'saved') return 'saved';
  return p || 'home';
}

export function Shell({ route, children }: { route: Route; children: ReactNode }) {
  const { session, profile } = useApp();
  const main = useRef<HTMLElement>(null);
  const sec = section(route);
  const [overHero, setOverHero] = useState(true);
  useEffect(() => { window.dispatchEvent(new CustomEvent('tct-hero', { detail: sec === 'home' && overHero })); }, [sec, overHero]);
  useEffect(() => {
    const el = main.current; if (!el) return;
    const f = () => setOverHero(el.scrollTop < 260);
    f(); el.addEventListener('scroll', f, { passive: true }); return () => el.removeEventListener('scroll', f);
  }, [route.raw]);

  // Pages with a commit action (.cta-bar) get the two-column layout; observe because data loads later.
  useLayoutEffect(() => {
    const el = main.current; if (!el) return;
    const check = () => el.classList.toggle('has-cta', !!el.querySelector(':scope > .cta-bar'));
    check();
    const mo = new MutationObserver(check); mo.observe(el, { childList: true });
    return () => mo.disconnect();
  }, []);
  useEffect(() => {
    const el = main.current; if (!el) return;
    el.scrollTop = 0;
    el.classList.remove('entering'); void el.offsetWidth; el.classList.add('entering');
    const t = setTimeout(() => el.classList.remove('entering'), 420);
    return () => clearTimeout(t);
  }, [route.raw.split('?')[0]]);

  const links: [string, string, string][] = [['explore', 'Caravans', 'explore'], ['parks', 'Parks', 'explore?kind=park'], ['routes', 'Routes', 'routes'], ['trips', 'Trips', 'trips']];
  if (profile?.is_host) links.push(['host', 'Hosting', 'host']);
  if (profile?.is_admin) links.push(['admin', 'Admin', 'admin']);
  const tabs: [string, string, string, string][] = [['home', 'Explore', 'compass', ''], ['saved', 'Saved', 'heart', 'saved'], ['trips', 'Trips', 'trips', 'trips'], ['host', 'Host', 'home', 'host'], ['profile', session ? 'Profile' : 'Sign in', 'user', session ? 'profile' : 'signin']];
  const p0 = route.path[0] || '';
  const showTabs = !['request', 'signin', 'l', 'route'].includes(p0) && !(p0 === 'host' && route.path[1]);
  const immersive = p0 === 'l' || p0 === 'route';   // full-bleed pages: no top bar on phones

  return (
    <div className="stage">
      <div className={'device' + (immersive ? ' immersive' : '') + (sec === 'home' ? ' home-page' : '') + (sec === 'home' && overHero ? ' at-home' : '')}>
        <header id="topnav" className="topnav">
          <div className="topnav-in">
            <a className="topnav-logo" href={href('')} aria-label="The Caravan Tribe home"><span className="logo-dark"><Logo size={34} /></span><span className="logo-light"><Logo size={34} light /></span></a>
            <span className="topnav-by" aria-label="A Raw Expeditions company">by <img src={RAW_LOGO} alt="Raw Expeditions" width={54} height={28} /></span>
            <nav className="topnav-links" aria-label="Main">
              {links.map(([k, l, to]) => <a key={k} href={href(to)} className={sec === k ? 'on' : ''} aria-current={sec === k ? 'page' : undefined}>{l}</a>)}
            </nav>
            <div className="topnav-right">
              {!profile?.is_host && <a className="btn ghost" href={href('host')}>List your caravan or land</a>}
              <a className="icon-btn" href={href('help')} aria-label="Help"><Icon name="help" size={22} /></a>
              {session
                ? <a className={'topnav-me' + (sec === 'profile' ? ' on' : '')} href={href('profile')} aria-label="Your profile"><span className="avatar sm">{initials(profile?.full_name || '', session.email)}</span></a>
                : <a className="btn primary" href={href('signin')}>Sign in</a>}
            </div>
          </div>
        </header>
        {api.mode === 'demo' && <DemoBanner />}
        <main ref={main} id="screen" className={'screen' + (showTabs ? ' has-nav' : '')}>
          {children}
          <Footer />
        </main>
        {showTabs && (
          <nav id="tabbar" className="tabbar" aria-label="App">
            {tabs.map(([k, l, ic, to]) => (
              <button key={k} className={(sec === k || (k === 'home' && ['explore', 'parks', 'routes'].includes(sec))) ? 'on' : ''} aria-current={sec === k ? 'page' : undefined} onClick={() => { haptic(); go(to); }}>{ic === 'heart' ? <HeartIcon /> : <Icon name={ic} size={22} />}<span>{l}</span></button>
            ))}
          </nav>
        )}
      </div>
      <Intro />
    </div>
  );
}

function DemoBanner() {
  const [open, setOpen] = useState(() => { try { return sessionStorage.getItem('tct-demo-note') !== '0'; } catch { return true; } });
  if (!open) return null;
  return (
    <div className="demo-banner" role="note">
      <Icon name="bulb" size={16} />
      <span><b>Demo mode.</b><span className="long"> Sample listings, and anything you add is kept only in this browser.</span> Sign-in code <b className="mono">123456</b>.</span>
      <button aria-label="Hide" onClick={() => { setOpen(false); try { sessionStorage.setItem('tct-demo-note', '0'); } catch { /* ignore */ } }}><Icon name="close" size={16} /></button>
    </div>
  );
}

export function Footer() {
  const col = (t: string, items: [string, string][]) => (
    <div className="sf-col"><b>{t}</b>{items.map(([l, to]) => <a key={l} href={href(to)}>{l}</a>)}</div>
  );
  return (
    <footer className="site-foot">
      <div className="sf-in">
        <div className="sf-brand"><Logo size={32} light /><p>Pull over somewhere wild. Caravans, parks and self-drive routes across India.</p><Seal label="THE TRIBE" size={76} bottom="EST. IN BIR" /></div>
        {col('Travel', [['Caravans', 'explore'], ['Caravan parks', 'explore?kind=park'], ['Tribe Routes', 'routes'], ['Your trips', 'trips']])}
        {col('Host', [['List your caravan', 'host/new?kind=caravan'], ['Open your land', 'host/new?kind=park'], ['How hosting works', 'help#hosting']])}
        {col('Help', [['Help and contact', 'help'], ['Join the tribe', 'join'], ['Terms', 'help#terms'], ['Privacy', 'help#privacy']])}
        <div className="sf-company"><img src={RAW_LOGO} alt="Raw Expeditions" width={120} height={62} />
          <p><b>The Caravan Tribe is a Raw Expeditions company.</b><br />Raw Expeditions Pvt. Ltd. · WeWork Enam Sambhav, C-20, G Block, BKC, Bandra East, Mumbai 400051<br />Base: Bir, Himachal Pradesh · <a href="mailto:wishwas@rawexpeditions.com">wishwas@rawexpeditions.com</a></p></div>
        {isAndroidBrowser && <a className="btn primary get-app" href={APK_URL}>Get the Android app</a>}
        {isIosBrowser && <p className="get-app ios-hint"><b>On iPhone:</b> tap the Share button in Safari, then <b>Add to Home Screen</b>, to open The Caravan Tribe like an app.</p>}
        <nav className="sf-mini" aria-label="More">{([['Help', 'help'], ['Host with us', 'host'], ['Join the tribe', 'join'], ['Terms', 'help#terms'], ['Privacy', 'help#privacy']] as const).map(([l, to]) => <a key={l} href={href(to)}>{l}</a>)}</nav>
        <p className="sf-legal">© {new Date().getFullYear()} Raw Expeditions Pvt. Ltd. Listings marked "Sample" are examples and cannot be booked for real. Sample photos are from Unsplash and credited on each image.</p>
      </div>
    </footer>
  );
}

// Opening intro: the caravan sting, once per browser session.
function Intro() {
  const [show, setShow] = useState(() => { try { return sessionStorage.getItem('tct-intro') !== '1'; } catch { return false; } });
  const [out, setOut] = useState(false);
  const [muted, setMuted] = useState(true);
  const [pct, setPct] = useState(0);
  const v = useRef<HTMLVideoElement>(null);
  const land = typeof window !== 'undefined' && window.innerWidth > window.innerHeight;
  const base = './video/intro_' + (land ? '16x9' : '9x16');
  const hide = () => { setOut(true); setTimeout(() => setShow(false), 450); };
  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem('tct-intro', '1'); } catch { /* ignore */ }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { const t = setTimeout(hide, 1800); return () => clearTimeout(t); }
    const t = setTimeout(hide, 11000);
    v.current?.play().catch(() => setTimeout(hide, 2000));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!show) return null;
  return (
    <div className={'splash' + (land ? ' land' : '') + (out ? ' out' : '')} aria-label="Opening film">
      <video ref={v} src={base + '.mp4'} poster={base + '.jpg'} muted={muted} playsInline autoPlay
        onTimeUpdate={e => { const el = e.currentTarget; if (el.duration) setPct((el.currentTime / el.duration) * 100); }}
        onEnded={() => setTimeout(hide, 500)} onError={() => setTimeout(hide, 1200)} />
      <div className="splash-ui">
        <button className="splash-btn" onClick={() => { setMuted(m => !m); if (v.current) { v.current.muted = !muted; v.current.play().catch(() => {}); } }}>{muted ? 'Sound on' : 'Sound off'}</button>
        <button className="splash-btn" onClick={hide}>Skip</button>
      </div>
      <div className="splash-bar"><span style={{ width: pct.toFixed(1) + '%' }} /></div>
    </div>
  );
}

function HeartIcon() {
  return <span style={{ display: 'inline-flex' }} aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></svg></span>;
}
