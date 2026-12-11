# Website & IT

How the Bozeman Makerspace website and related services work, and how to keep them running. Written
for a volunteer who is taking over and isn't a web developer.

- **Code:** https://github.com/BozemanMakers/bozemanmakers.org
- **Developer notes:** https://github.com/BozemanMakers/bozemanmakers.org/blob/master/README.md
- **Planning record:** https://github.com/BozemanMakers/bozemanmakers.org/tree/master/docs/decisions

---

## 1. What runs where

| Thing | Where it lives | Notes |
| --- | --- | --- |
| **Website** — https://bozemanmakers.org | Static site built with Astro, hosted on **Cloudflare Workers** (Worker name `bozemanmakers-org`) | `www.bozemanmakers.org` redirects to `bozemanmakers.org`. Hosting is free. |
| **Wiki** — https://wiki.bozemanmakerspace.com | **BookStack** | Owns tool details, policies and the FAQ. The site links to it. The `wiki.spen.cc` alias should never be linked. |
| **Email** | Shared mailbox **makers@bozemanmakers.com** | Officers already check it. `bozemanmakers.com` mail is on **Google Workspace** (per its MX records). `bozemanmakers.org` has Rackspace MX records, but nothing on the site uses an `@bozemanmakers.org` address; confirm whether a Rackspace account still exists. |
| **Contact form** | `/contact/` page → the Worker → **Resend** → makers@bozemanmakers.com | Protected by Cloudflare Turnstile, a hidden honeypot field and a link filter. See §4. |
| **Memberships** | **Memberful** (bozemanmakerspace.memberful.com) | Signup buttons go to Memberful checkout. New members come back to `/thank-you/`. |
| **Donations** | **Stripe** payment link | Replaced the old PayPal button. |
| **Newsletter** | **MailerLite** | The site links to the MailerLite signup page (a button, not an embedded form). |
| **Events calendar** | **Google Calendar** embed on the home page | The calendar must stay public, or visitors see a sign-in box. |
| **Photos** | Google Photos shared album | Linked from the footer. |
| **Facebook** | https://www.facebook.com/bozemanmakerspace | Linked from the footer. |
| **Slack** | Members' workspace | Members get access at onboarding. It isn't linked publicly. |

All of these links are stored in one file, `src/data/org.ts` (see §2).

---

## 2. Making common edits

### Where things are

| To change… | Edit this file |
| --- | --- |
| Hours, prices, membership plans, officers, address, email, training info, Stripe/MailerLite/Facebook/Photos/calendar links | [`src/data/org.ts`](https://github.com/BozemanMakers/bozemanmakers.org/blob/master/src/data/org.ts) |
| Links to wiki pages | [`src/data/wiki.ts`](https://github.com/BozemanMakers/bozemanmakers.org/blob/master/src/data/wiki.ts) |
| Page titles, search descriptions, image alt text, form labels | [`src/content/microcopy.ts`](https://github.com/BozemanMakers/bozemanmakers.org/blob/master/src/content/microcopy.ts) |
| Bylaws | [`src/content/bylaws.md`](https://github.com/BozemanMakers/bozemanmakers.org/blob/master/src/content/bylaws.md). The site copy is the official one. Update the wiki mirror and its "last synced" date at the same time. |
| Home page photos | `src/assets/hero/` (see the README's "Hero photos" section) |
| Page text | `src/pages/*.astro` |

Facts in `org.ts` are entered once and used everywhere: on the pages, the footer, search-engine data and
`/llms.txt`. **Don't type hours or prices directly into a page.** When the public night changes, update
every line in the `hours` block.

### Copy rules

- Visible text comes from the old site or the wiki. Each block has a `<!-- source: … -->` comment
  saying where it came from. Keep those comments, and update them when you change the text.
- Don't add marketing copy.

### How to edit (no software needed)

1. Sign in to GitHub with an account that has access to the **BozemanMakers** organization.
2. Open the file (for example `src/data/org.ts`) and click the **pencil (Edit)** icon.
3. Make the change. Keep the quotes and commas exactly as they are.
4. Click **Commit changes…** and commit straight to `master`, with a short message like
   "Update Thursday hours".
5. **Cloudflare Workers Builds** builds and deploys the site automatically. It usually takes 1–2 minutes.

### Checking a deploy

- In Cloudflare: **Workers & Pages → bozemanmakers-org → Deployments**. The newest build should show as
  successful. If a build fails, open it to read the log. The live site keeps running the previous
  version until a build succeeds.
- Then open https://bozemanmakers.org and do a hard refresh. After changing facts, check the **home**
  and **membership** pages.
- If you broke something, go to the file's **History** on GitHub and undo the change (edit it back and
  commit again).

---

## 3. Local development (optional)

You only need this for bigger changes. Small edits work fine in the GitHub web editor.

1. Install **Node 24**. The version is pinned in `.nvmrc` (`24`, which Cloudflare's build uses) and in
   `.tool-versions` (`nodejs 24.18.0`, for asdf).
2. Clone the repo and run:

```bash
npm install
npm run dev         # local preview of the site at the address it prints
npm run check       # type checks; run before committing
npm run build       # full build into dist/, which is what Cloudflare runs
```

- `npm run dev:worker` runs the site **and** the contact form Worker locally (wrangler dev). Put local
  test values in a `.dev.vars` file. Never commit that file.
- Don't run `npm run deploy` by hand. Pushing to `master` deploys.

---

## 4. Contact form

**How it works:** the form on `/contact/` posts to `/api/contact`. A small Worker
([`worker/contact.ts`](https://github.com/BozemanMakers/bozemanmakers.org/blob/master/worker/contact.ts))
runs these checks, in this order:

1. The request came from this site.
2. The hidden honeypot field is empty.
3. A rough per-visitor rate limit.
4. The name and email look valid.
5. The link filter: no links in the name, and at most two in the message.
6. **Cloudflare Turnstile.**

If everything passes, the Worker sends the message through **Resend** to makers@bozemanmakers.com, with
reply-to set to the sender, and the visitor is redirected to `/message-sent/`.

### Settings (names only — the values are kept in Cloudflare, never in GitHub or the wiki)

| Name | Type | What it is |
| --- | --- | --- |
| `RESEND_API_KEY` | Secret | Resend API key |
| `CONTACT_TO` | Variable | Where messages go (makers@bozemanmakers.com) |
| `CONTACT_FROM` | Variable | Sender address. It must be on a domain verified in Resend. |
| `TURNSTILE_SECRET` | Secret | Turnstile secret key |
| `TURNSTILE_HOSTNAMES` | Variable in [`wrangler.jsonc`](https://github.com/BozemanMakers/bozemanmakers.org/blob/master/wrangler.jsonc) | Set to `bozemanmakers.org`. Change it in the repo, not the dashboard. Never add `localhost` here. |

The first four are set in **Cloudflare dashboard → Workers & Pages → bozemanmakers-org → Settings →
Variables & Secrets**. The Turnstile *site key* (the public one) is in `src/pages/contact.astro`.

**Turnstile fails closed.** If the secret is missing or Cloudflare's check errors, every message is
rejected. Visitors see an error that points them to email instead. Visitors who have JavaScript turned
off can't pass Turnstile, so they need to use email.

### If messages stop arriving

1. Send a test message yourself through https://bozemanmakers.org/contact/.
2. **Resend dashboard → Emails/Logs:** did Resend receive the message, and was it delivered or did it
   bounce? Also check that the sending domain is still verified.
3. **Cloudflare → bozemanmakers-org → Observability / Logs:** look for `Resend error` lines or 4xx/5xx
   responses on `/api/contact`. A 503 means a Resend setting is missing. A 403 means Turnstile
   rejected the message.
4. **Cloudflare → Turnstile → the widget's analytics:** check whether real visitors are failing the
   challenge.
5. Check the spam folder of makers@bozemanmakers.com.
6. Until it's fixed, people can still use the `mailto:` email link on the contact page.

---

## 5. Redirects and security headers

- [`public/_redirects`](https://github.com/BozemanMakers/bozemanmakers.org/blob/master/public/_redirects):
  sends old WordPress URLs (and the retired `/hebocon/` page) to the home page, adds the trailing
  slash (`/tools` → `/tools/`), and keeps the old `/sitemap.xml` address working. Format:
  `old-path  new-path  301`. Tool and bylaws anchors (`#…`) are kept on purpose, so don't rename them.
  The full map is in `docs/decisions/05-url-and-redirect-map.md`.
- [`public/_headers`](https://github.com/BozemanMakers/bozemanmakers.org/blob/master/public/_headers):
  security headers for every page, including a **Content-Security-Policy (CSP)**.

> **Important:** the CSP only allows the site itself, Cloudflare Turnstile
> (`challenges.cloudflare.com`) and the Google Calendar iframe (`calendar.google.com`). **Any new
> third-party script, iframe, font or image host must be added to the CSP in `public/_headers`, or
> browsers will silently block it.** Add the smallest rule that works, such as `frame-src` for an
> iframe or `script-src` for a script.

---

## 6. Accounts

**Store every login in a shared password manager that the officers control**, not in one person's
browser or email. When someone steps down, hand over their accounts and change the passwords.

| System | What it's for | Who holds it |
| --- | --- | --- |
| Cloudflare | Website hosting, Worker, Turnstile, DNS, build/deploy | Created. Holder: TBD — fill in |
| GitHub (`BozemanMakers` org) | Website code; edits trigger deploys | Created. Org owners: TBD — fill in |
| Resend | Sends contact-form email | Set up 2026-12-09. Holder: TBD — fill in |
| Domain registrar (`bozemanmakers.org`) | Domain renewal, nameservers | TBD — fill in |
| Domain registrar (`bozemanmakers.com`, `bozemanmakerspace.com`) | Email and wiki domains | TBD — fill in |
| Google Workspace | `@bozemanmakers.com` email, incl. `makers@` | TBD — fill in |
| Rackspace | `bozemanmakers.org` MX only; may be unused | TBD — confirm it still exists |
| Memberful | Membership plans, checkout, member portal | TBD — fill in |
| Stripe | Donation payment link | Treasurer |
| MailerLite | Newsletter | TBD — fill in |
| Google account | Owns the events calendar and the Photos album | TBD — fill in |
| BookStack wiki | Wiki admin | TBD — fill in |
| Slack | Workspace admin | TBD — fill in |
| Facebook page | Page admin | TBD — fill in |
| WordPress.com (old site) | Old site. Cancel the plan after the move, but keep the domain. | TBD — fill in |

---

## 7. Yearly checklist

Do this after the **September officer election**, or at the annual meeting.

- [ ] Update `officers` (year and names) in `src/data/org.ts`, and the wiki's Current Officers page.
- [ ] Review **hours** and **membership prices** in `org.ts`. Check that prices match the Memberful
      plans.
- [ ] Click every link in the header and footer, the membership buttons, Donate, Newsletter, Photos,
      Facebook and the wiki links. Open the calendar in a private window to confirm it's still public.
- [ ] Send a test message through the contact form.
- [ ] Renew the domains (`bozemanmakers.org`, `bozemanmakers.com`, `bozemanmakerspace.com`). Registrar
      and renewal dates: TBD — fill in. Turn on auto-renew where you can.
- [ ] Check Cloudflare's and Resend's free-tier limits for changes, and look for billing notices.
- [ ] Update the account holders in §6 and the password manager.
- [ ] If the bylaws were amended, update `src/content/bylaws.md` and the wiki mirror together.

---

## 8. Background and planning docs

The reasoning behind all of this is in the repo under **`docs/decisions/`**:
https://github.com/BozemanMakers/bozemanmakers.org/tree/master/docs/decisions

| File | What's in it |
| --- | --- |
| `04-new-site-plan.md` | Site map, page plans, integrations, cost |
| `05-url-and-redirect-map.md` | Every redirect and preserved anchor |
| `06-open-questions.md` | Decisions made, facts confirmed, accounts, risks |
| `07-hosting-decision.md` | Why Cloudflare, free-tier limits, how to move hosts if needed |
| `08-mvp-build-plan.md` | Build plan, copy rules, contact-form choices |

The site is plain static files plus one small Worker. If Cloudflare ever stops working for us, the
build can move to another static host such as Netlify. Only the contact form handler would need
rewriting (see `07-hosting-decision.md` §4).
