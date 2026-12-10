# Going live: Supabase + GitHub Pages

About 15 minutes. The app runs in **demo mode** (sample data kept in the browser) until steps 1–5 are done; after that, accounts, listings and bookings are real.

## 1. Create the Supabase project

1. Sign up at [supabase.com](https://supabase.com) (the free plan is enough to start).
2. **New project** → name `the-caravan-tribe`, region **Mumbai (ap-south-1)**, set a strong database password and keep it in your password manager.

## 2. Create the database

In the project, open **SQL Editor → New query**, and run these files from this repo, one at a time, in this order:

1. `supabase/migrations/20261130000001_init.sql` — tables, rules, triggers
2. `supabase/migrations/20261130000002_storage.sql` — the photo bucket
3. `supabase/seed.sql` — *optional*: the 12 sample listings, marked "Sample". Remove them before launch with
   `delete from public.listings where is_sample;`

## 3. Sign-in by email code

**Authentication → Sign In / Providers → Email**: keep Email enabled, **Confirm email** on, and **Email OTP length 6**.

If Supabase doesn't let you edit the templates on its built-in sender, do the "own email sender" step below first, then come back.

**Authentication → Emails → Templates**: the app asks for a 6-digit code, so the emails must show it. In both **Confirm signup** and **Magic Link**, replace the body with:

```html
<h2>Your Caravan Tribe code</h2>
<p>Enter this code to sign in:</p>
<p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
<p>It expires in 1 hour. If you didn't ask for it, ignore this email.</p>
```

**Authentication → URL Configuration → Site URL**: `https://thecaravantribe-debug.github.io/the-caravan-tribe/` (change it when the domain is ready).

**Before launch: set up your own email sender.** Supabase's built-in sender only sends a few emails an hour and is meant for testing. Under **Authentication → Emails → SMTP Settings**, add any SMTP service (Zoho Mail, Brevo, Resend, Amazon SES) using an address like `hello@rawexpeditions.com`.

## 4. Make yourself an admin

Sign in to the app once with your email (so the account exists), then run in the SQL Editor:

```sql
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'wishwas@rawexpeditions.com');
```

The **Admin** tab then appears: it lists listings waiting for review (approve, or send back with a note) and all bookings.

## 5. Connect the app

**Project Settings → API** shows the **Project URL** and the **anon public** key. The anon key is meant to be public; the database rules decide what each person can see and do.

**In the project**, put the public values in `web/.env.production` (already filled in for the live project):

| Setting | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | the **publishable** key (`sb_publishable_…`). Never the secret key. |
| `VITE_PAY_UPI_ID` | the UPI ID travellers pay to, e.g. `rawexpeditions@hdfcbank` |
| `VITE_PAY_NAME` | name shown in the UPI app |
| `VITE_SUPPORT_WHATSAPP` | WhatsApp number with country code, digits only |

Then **Settings → Pages → Build and deployment → Source: GitHub Actions**. Every push to `main` runs the database tests and the app tests, builds, and publishes to `https://thecaravantribe-debug.github.io/the-caravan-tribe/`.

**On your Mac** (to run it locally): copy `web/.env.example` to `web/.env.local`, fill in the same values, then `cd web && npm install && npm run dev`.

## 6. Custom domain later

When you buy a domain (for example `caravantribe.in`): Settings → Pages → Custom domain, add the DNS records GitHub shows, then update the Supabase **Site URL** to the new address.

## How money moves in v1

1. The traveller sends a request. Nothing is paid.
2. The host accepts. The traveller's trip page shows **Pay ₹X by UPI** to `VITE_PAY_UPI_ID`, with the booking reference as the note.
3. When the money arrives, the host taps **Payment received** (admins can too).
4. Raw Expeditions pays the host their share: the stay amount, without the 7% service fee and GST. The host's dashboard shows this amount on every request.

Online card/UPI checkout (Razorpay or Cashfree) and automatic host payouts are the next step after launch.

## Checks before inviting real users

- [ ] Own SMTP sender set up (step 3)
- [ ] Sample listings removed, or clearly intended to stay as examples
- [ ] Terms and privacy text in **Help** replaced with the final versions (the app shows summaries now)
- [ ] `VITE_PAY_UPI_ID` set to the company's UPI ID
- [ ] Supabase **Database → Backups** checked (daily backups need a paid plan)
