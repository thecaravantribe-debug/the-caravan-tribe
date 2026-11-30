// PGlite is installed with the web app's dev dependencies (cd web && npm install).
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const req = createRequire(new URL('../../web/package.json', import.meta.url));
const { PGlite } = await import(pathToFileURL(req.resolve('@electric-sql/pglite')).href);
import { readFileSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const h = dirname(fileURLToPath(import.meta.url)) + '/..';
const db = new PGlite();
await db.exec(readFileSync(h+'/tests/supabase_stubs.sql','utf8'));
for (const f of readdirSync(h+'/migrations').sort()) await db.exec(readFileSync(h+'/migrations/'+f,'utf8'));
await db.exec(readFileSync(h+'/seed.sql','utf8'));
await db.exec(readFileSync(h+'/seed.sql','utf8')); // idempotent
await db.exec(`set role anon`);
const rows = (await db.query(`select kind, count(*)::int n, count(rating)::int rated from public.listings where is_sample group by kind order by kind`)).rows;
const photos = (await db.query(`select count(*)::int n from public.listing_photos`)).rows[0].n;
const ok = rows.length === 2 && rows[0].n === 5 && rows[1].n === 7 && rows.every(r => r.rated === 0) && photos === 12;
console.log(ok ? 'seed: 5 caravans, 7 parks, 12 photos, no made-up ratings, safe to run twice' : 'seed check FAILED ' + JSON.stringify({ rows, photos }));
process.exit(ok ? 0 : 1);
