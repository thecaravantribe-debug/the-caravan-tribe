// Runs the migrations on an in-memory Postgres (PGlite) with Supabase stand-ins and checks the
// access rules end to end: who can see, create and change what.
// Usage: node supabase/tests/policies.test.mjs   (needs: npm i @electric-sql/pglite)
// PGlite is installed with the web app's dev dependencies (cd web && npm install).
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const req = createRequire(new URL('../../web/package.json', import.meta.url));
const { PGlite } = await import(pathToFileURL(req.resolve('@electric-sql/pglite')).href);
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const db = new PGlite();
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗', name); } };

async function sql(q, params) { return (await db.query(q, params)).rows; }
async function as(uid, fn) {
  await db.exec(uid ? `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`
                    : `set role anon; select set_config('request.jwt.claim.sub', '', false);`);
  try { return await fn(); } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
}
async function fails(fn) { try { await fn(); return false; } catch (e) { return e.message || true; } }

await db.exec(readFileSync(join(here, 'supabase_stubs.sql'), 'utf8'));
for (const f of readdirSync(join(here, '../migrations')).sort()) await db.exec(readFileSync(join(here, '../migrations', f), 'utf8'));

const A = '00000000-0000-0000-0000-00000000000a', H = '00000000-0000-0000-0000-00000000000b',
      T = '00000000-0000-0000-0000-00000000000c', O = '00000000-0000-0000-0000-00000000000d';
for (const [id, name] of [[A, 'Admin User'], [H, 'Tenzin Norbu'], [T, 'Aditi Kulkarni'], [O, 'Other Person']])
  await sql(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, name.split(' ')[0].toLowerCase() + '@x.in', { full_name: name }]);
await sql(`update public.profiles set is_admin = true where id = $1`, [A]);

console.log('profiles');
ok((await sql(`select count(*)::int n from public.profiles`))[0].n === 4, 'signing up creates a profile');
await as(T, () => sql(`update public.profiles set is_admin = true, city = 'Pune' where id = $1`, [T]));
const tp = (await sql(`select is_admin, city from public.profiles where id = $1`, [T]))[0];
ok(tp.is_admin === false && tp.city === 'Pune', 'users can edit their profile but cannot make themselves admin');
ok((await as(T, () => sql(`select id from public.profiles`))).length === 1, 'users only see their own profile');

console.log('listings');
const day = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const [L] = await as(H, () => sql(`insert into public.listings (host_id, kind, title, region, place, rate, caravan_type, sleeps, use_modes, status)
  values ($1, 'caravan', 'Spiti Nomad', 'Himachal', 'Manali', 9500, 'Motorhome', 4, '{self_drive}', 'live') returning id, status`, [H]));
ok(L.status === 'draft', 'a host cannot publish directly: new listing starts as draft');
ok((await sql(`select is_host from public.profiles where id = $1`, [H]))[0].is_host === true, 'creating a listing marks the user as a host');
ok(!!(await fails(() => as(O, () => sql(`insert into public.listings (host_id, kind, title, rate, caravan_type, sleeps, use_modes) values ($1, 'caravan', 'Fake', 5000, 'Campervan', 2, '{self_drive}')`, [H])))), 'nobody can create a listing in someone else\'s name');
await as(H, () => sql(`update public.listings set status = 'submitted' where id = $1`, [L.id]));
ok(!!(await fails(() => as(H, () => sql(`update public.listings set status = 'live' where id = $1`, [L.id])))), 'a host cannot approve their own listing');
ok((await as(null, () => sql(`select id from public.listings`))).length === 0, 'the public cannot see listings under review');
await as(A, () => sql(`update public.listings set status = 'live' where id = $1`, [L.id]));
ok((await as(null, () => sql(`select id from public.listings`))).length === 1, 'after admin approval the listing is public');
await as(H, () => sql(`update public.listings set host_id = $2 where id = $1`, [L.id, O]));
ok((await sql(`select host_id from public.listings where id = $1`, [L.id]))[0].host_id === H, 'a listing cannot be handed to another owner');
await as(O, () => sql(`update public.listings set rate = 1 where id = $1`, [L.id]));
ok((await sql(`select rate from public.listings where id = $1`, [L.id]))[0].rate === 9500, 'other users cannot edit someone else\'s listing');

console.log('bookings');
const [B1] = await as(T, () => sql(`insert into public.bookings (listing_id, traveller_id, host_id, start_date, end_date, guests, mode, total, status)
  values ($1, $2, $3, $4, $5, 2, 'self_drive', 41139, 'accepted') returning id, status, host_id`, [L.id, T, O, day(10), day(14)]));
ok(B1.status === 'requested' && B1.host_id === H, 'a new booking is a request, linked to the real host');
const [B2] = await as(O, () => sql(`insert into public.bookings (listing_id, traveller_id, host_id, start_date, end_date, guests, total) values ($1, $2, $3, $4, $5, 2, 30000) returning id`, [L.id, O, H, day(12), day(15)]));
ok(!!(await fails(() => as(T, () => sql(`update public.bookings set status = 'accepted' where id = $1`, [B1.id])))), 'a traveller cannot accept their own request');
await as(H, () => sql(`update public.bookings set status = 'accepted' where id = $1`, [B1.id]));
ok((await sql(`select status from public.bookings where id = $1`, [B1.id]))[0].status === 'accepted', 'the host can accept a request');
ok(!!(await fails(() => as(H, () => sql(`update public.bookings set status = 'accepted' where id = $1`, [B2.id])))), 'overlapping bookings cannot both be accepted');
ok(!!(await fails(() => as(O, () => sql(`insert into public.bookings (listing_id, traveller_id, host_id, start_date, end_date, guests, total) values ($1, $2, $3, $4, $5, 2, 1) `, [L.id, O, H, day(11), day(13)])))), 'nobody can request nights that are already booked');
ok(!!(await fails(() => as(T, () => sql(`insert into public.bookings (listing_id, traveller_id, host_id, start_date, end_date, guests, total) values ($1, $2, $3, $4, $5, 9, 1)`, [L.id, T, H, day(20), day(22)])))), 'guests cannot exceed what the caravan sleeps');
ok(!!(await fails(() => as(H, () => sql(`insert into public.bookings (listing_id, traveller_id, host_id, start_date, end_date, guests, total) values ($1, $2, $2, $3, $4, 2, 1)`, [L.id, H, day(30), day(32)])))), 'hosts cannot book their own listing');
await as(T, () => sql(`update public.bookings set total = 1 where id = $1`, [B1.id]));
ok((await sql(`select total from public.bookings where id = $1`, [B1.id]))[0].total === 41139, 'the agreed price cannot be edited afterwards');
await as(T, () => sql(`update public.bookings set paid_at = now() where id = $1`, [B1.id]));
ok((await sql(`select paid_at from public.bookings where id = $1`, [B1.id]))[0].paid_at === null, 'a traveller cannot mark their own booking as paid');
await as(H, () => sql(`update public.bookings set paid_at = now() where id = $1`, [B1.id]));
ok((await sql(`select paid_at from public.bookings where id = $1`, [B1.id]))[0].paid_at !== null, 'the host can record that payment arrived');
ok((await as(O, () => sql(`select id from public.bookings`))).length === 1, 'people only see their own bookings');
ok((await as(T, () => sql(`select full_name from public.profiles where id = $1`, [H])))[0]?.full_name === 'Tenzin Norbu', 'after acceptance the traveller can see the host\'s name');
ok((await as(O, () => sql(`select full_name from public.profiles where id = $1`, [H]))).length === 0, 'strangers cannot see the host\'s details');
ok((await as(null, () => sql(`select day from public.unavailable_days where listing_id = $1`, [L.id]))).length === 4, 'the public calendar shows the 4 booked nights, not who booked');
await as(H, () => sql(`insert into public.blocked_dates (listing_id, day) values ($1, $2)`, [L.id, day(25)]));
ok(!!(await fails(() => as(T, () => sql(`insert into public.bookings (listing_id, traveller_id, host_id, start_date, end_date, guests, total) values ($1, $2, $3, $4, $5, 2, 1)`, [L.id, T, H, day(24), day(26)])))), 'dates the host blocked cannot be requested');
ok(!!(await fails(() => as(O, () => sql(`insert into public.blocked_dates (listing_id, day) values ($1, $2)`, [L.id, day(40)])))), 'only the host can block dates');

console.log('reviews');
ok(!!(await fails(() => as(T, () => sql(`insert into public.reviews (booking_id, listing_id, author_id, stars) values ($1, $2, $3, 5)`, [B1.id, L.id, T])))), 'no review before the trip is completed');
await as(A, () => sql(`update public.bookings set status = 'completed' where id = $1`, [B1.id]));
await as(T, () => sql(`insert into public.reviews (booking_id, listing_id, author_id, stars, body) values ($1, $2, $3, 4, 'Warm at night')`, [B1.id, L.id, T]));
const r = (await as(null, () => sql(`select rating, review_count from public.listings where id = $1`, [L.id])))[0];
ok((await as(null, () => sql(`select author_name from public.review_cards`)))[0]?.author_name === 'Aditi', 'reviews show the author\'s first name only');
ok(Number(r.rating) === 4 && r.review_count === 1, 'a review updates the listing rating');
ok(!!(await fails(() => as(O, () => sql(`insert into public.reviews (booking_id, listing_id, author_id, stars) values ($1, $2, $3, 1)`, [B1.id, L.id, O])))), 'only the traveller on that trip can review it');

console.log('awareness and storage');
await as(null, () => sql(`insert into public.waitlist (email, role) values ('a@b.in', 'landowner')`));
await as(null, () => sql(`insert into public.survey_responses (answers) values ('{"must_have":["Clean toilets"]}')`));
ok(!!(await fails(() => as(null, () => sql(`select * from public.waitlist`)))), 'the public can join the waitlist but cannot read it');
ok((await as(A, () => sql(`select * from public.survey_responses`))).length === 1, 'admins can read survey answers');
ok((await as(null, () => sql(`select first_name from public.host_cards`)))[0]?.first_name === 'Tenzin', 'public host card shows the first name only');
await db.exec(`grant usage on schema storage to authenticated; grant select, insert on storage.objects to authenticated;`);
await as(H, () => sql(`insert into storage.objects (bucket_id, name) values ('listing-photos', $1)`, [`${H}/${L.id}/1.jpg`]));
ok(!!(await fails(() => as(H, () => sql(`insert into storage.objects (bucket_id, name) values ('listing-photos', $1)`, [`${T}/x.jpg`])))), 'hosts can only upload into their own photo folder');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
