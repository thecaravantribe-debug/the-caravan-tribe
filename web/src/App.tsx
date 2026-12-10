import { useEffect } from 'react';
import { Shell } from './components/Shell';
import { go, RequireSignIn, useApp, useRoute } from './lib/app';
import { Explore } from './screens/Explore';
import { Home } from './screens/Home';
import { HostCalendar, HostHome, HostIntro } from './screens/Host';
import { Listing } from './screens/Listing';
import { ListingEditor } from './screens/ListingEditor';
import { Admin, Help, Join, Profile, RouteDetail, Routes } from './screens/More';
import { Request } from './screens/Request';
import { Saved } from './screens/Saved';
import { SignIn } from './screens/SignIn';
import { Trip, Trips } from './screens/Trips';

export function App() {
  const route = useRoute();
  const { session, ready, profile } = useApp();
  // Someone who signed in by tapping the email link lands here without a name yet: ask for it once.
  useEffect(() => {
    if (session && profile && !profile.full_name && route.path[0] !== 'signin') go('signin?next=' + encodeURIComponent(route.raw.startsWith('access_token') ? 'explore' : route.raw || 'explore'));
  }, [session, profile, route.raw]); // eslint-disable-line react-hooks/exhaustive-deps
  const [a, b, c] = route.path;
  const here = route.raw;
  let page;
  switch (a) {
    case undefined: case '': page = <Home />; break;
    case 'explore': page = <Explore route={route} />; break;
    case 'l': page = <Listing id={b} key={b} />; break;
    case 'request': page = <Request id={b} key={b} />; break;
    case 'signin': page = <SignIn route={route} />; break;
    case 'trips': page = <RequireSignIn next={here}><Trips /></RequireSignIn>; break;
    case 'trip': page = <RequireSignIn next={here}><Trip id={b} /></RequireSignIn>; break;
    case 'profile': page = <RequireSignIn next={here}><Profile /></RequireSignIn>; break;
    case 'host':
      if (!b) page = ready && !session ? <HostIntro /> : <RequireSignIn next={here}><HostHome /></RequireSignIn>;
      else if (b === 'new') page = <RequireSignIn next={here}><ListingEditor route={route} /></RequireSignIn>;
      else if (b === 'edit') page = <RequireSignIn next={here}><ListingEditor id={c} route={route} key={c} /></RequireSignIn>;
      else if (b === 'calendar') page = <RequireSignIn next={here}><HostCalendar id={c} /></RequireSignIn>;
      break;
    case 'admin': page = <RequireSignIn next={here}><Admin /></RequireSignIn>; break;
    case 'routes': page = <Routes />; break;
    case 'route': page = <RouteDetail id={b} />; break;
    case 'help': page = <Help />; break;
    case 'join': page = <Join />; break;
    case 'saved': page = <Saved />; break;
  }
  return <Shell route={route}>{page || <Home />}</Shell>;
}
