import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const h = dirname(fileURLToPath(import.meta.url)) + '/..';
const db = new PGlite();
await db.exec(readFileSync(h+'/tests/supabase_stubs.sql','utf8'));
for (const f of readdirSync(h+'/migrations').sort()) await db.exec(readFileSync(h+'/migrations/'+f,'utf8'));
await db.exec(readFileSync(h+'/seed.sql','utf8'));
await db.exec(readFileSync(h+'/seed.sql','utf8')); // idempotent
await db.exec(`set role anon`);
console.log((await db.query(`select kind, count(*)::int, min(rating)::text, sum(review_count)::int from public.listings group by kind`)).rows);
console.log((await db.query(`select count(*)::int from public.listing_photos`)).rows);
