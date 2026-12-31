# Boat pages

The top of every page in `Orca/boats/` and `Orca/en/boats/` (gallery, spec tiles, amenities and the
booking box with add-ons and a live total) is generated:

```bash
node boats-src/build.mjs           # all boats, Arabic + English
node boats-src/build.mjs orca-7    # one boat
```

- `data.mjs`: prices, people rules, add-ons and amenities per boat. **Change a price here, then rebuild.**
  The old full price list under "تفاصيل القارب وجدول الأسعار الكامل" on each page is plain HTML
  (between `BP:LEGACY` markers): update it by hand too, together with the JSON-LD offers in `<head>`.
- `extracted.json`: titles, badges, marinas and photo lists taken once from the old pages (`extract.mjs`).
  To add or reorder photos, edit this file and rebuild.
- `meta.mjs`: `<title>`, meta description and og: tags of the Arabic pages, written from `data.mjs` on every build,
  so Google shows the same prices as the booking box. English titles and descriptions are edited in the page.
- `icons.mjs`: the line icons.
- `reviews.mjs`: the rating (out of 5) and customer comments shown under the title and in the
  "تقييمات العملاء" section of each page. A boat not listed shows "no ratings yet". Add comments here and rebuild.
- `Orca/boat-booking.css` and `Orca/boat-booking.js`: styles and behaviour. After editing them, bump
  `ASSET_V` in `build.mjs` and rebuild.

## Home page cards

- `cards.py`: makes the square 800×800 cover for every boat card in `Orca/images/cards/` (smart crop,
  sharpened, WebP). Adjust the crop of one boat in `card-focus.json` (`focus` 0–1, or another `src`).
  Run `python3 boats-src/cards.py`.
- `home.mjs`: points the home-page cards (Arabic and English) at those covers and writes the price line
  (creek cruises show the hourly price, e.g. "480 / per hour"). Run `node boats-src/home.mjs` after
  changing prices in `data.mjs`. Styles are in `Orca/home-cards.css` (bump `CSS_V` in `home.mjs`).

## Live Google Calendar availability

- `setup-calendars.mjs`: creates one private Google Calendar per boat (Asia/Riyadh), shares it with the
  owner email (`role: owner`), and writes `boats-src/calendars.json` (idempotent).
- `build-worker.mjs`: embeds `boats-src/calendars.json` into `worker/index.js` (wired via root
  `wrangler.jsonc` with `run_worker_first: ["/api/*"]`). Requires `GOOGLE_CLIENT_EMAIL` and
  `GOOGLE_PRIVATE_KEY` in Cloudflare Worker Secrets.
- `worker/confirm.js` (edit by hand): the 📅 link in the WhatsApp message (`/api/cal?b=<slug>&…`) opens a
  confirmation page that saves the booking straight into that boat's calendar. Saving needs the team code
  once per device; only its hash is in the file. It warns on conflicts, never saves twice, and can undo.
  The team can change the date, time, duration and price there, and add preparation time after the trip
  (the only gap between trips). After saving it shows a customer message to copy in Arabic or English. The
  captain's number, boat location and bank account are typed on that page once and kept in the private
  calendars (event `orcainfo0001`, 1 Jan 2000), never in this public repo.
- Party trip (`party`): added in `data.mjs` to every boat with a creek cruise, at the same price. Its questions
  are in `partyStep` (`build.mjs`) and `partyAnswers` (`boat-booking.js`); `confirm.js` reads the same parameters.

## Visit and WhatsApp click counters

- `Orca/track.js` is on every page (added by this folder's `build.mjs`, the two blog builders, and by hand on the home and
  terms pages). It counts one visit per browser session and every WhatsApp or phone click, with the source (ChatGPT, Google…)
  and the page. No cookies, IP or personal data. After editing it, bump `?v=` everywhere it is linked.
- `worker/stats.js` (edit by hand): `/api/e` receives events, `/api/stats` is the Arabic report for the team (same team code as
  the booking page). Totals live in one SQLite Durable Object (`STATS` in `wrangler.jsonc`). Without that binding nothing is counted.
