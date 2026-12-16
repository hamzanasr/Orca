#!/usr/bin/env node
// Creates (or updates) one private Google Calendar per boat in boats-src/data.mjs,
// shares each calendar with the owner email (role: owner), and writes boats-src/calendars.json.
// Idempotent: re-running only creates calendars for boats that do not yet have one.
//
// Usage:
//   GOOGLE_SA_KEY_FILE=/path/to/key.json node boats-src/setup-calendars.mjs bookorcasa@gmail.com
//   GOOGLE_SA_KEY_FILE=/path/to/key.json node boats-src/setup-calendars.mjs bookorcasa@gmail.com large-yacht orca-7
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { BOATS } from './data.mjs';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const EXTRACTED = JSON.parse(fs.readFileSync(path.join(SRC, 'extracted.json'), 'utf8'));
const OUT_FILE = path.join(SRC, 'calendars.json');
const KEY_FILE = process.env.GOOGLE_SA_KEY_FILE;
const OWNER_EMAIL = process.argv[2];
const SYNC_ONLY = process.argv.includes('--sync-only');
const ONLY = new Set(process.argv.slice(3).filter((a) => !a.startsWith('--')));

if (!KEY_FILE || !fs.existsSync(KEY_FILE)) {
  console.error('Set GOOGLE_SA_KEY_FILE to your Google Service Account JSON file path.');
  process.exit(1);
}
if (!OWNER_EMAIL || !OWNER_EMAIL.includes('@')) {
  console.error('Usage: GOOGLE_SA_KEY_FILE=... node boats-src/setup-calendars.mjs <owner-email> [slug ...]');
  process.exit(1);
}

const sa = JSON.parse(fs.readFileSync(KEY_FILE, 'utf8'));
const b64u = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

async function getToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = b64u({ alg: 'RS256', typ: 'JWT' });
  const claim = b64u({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/calendar',
    aud: sa.token_uri,
    iat: now,
    exp: now + 3600,
  });
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${header}.${claim}`), sa.private_key).toString('base64url');
  const res = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claim}.${sig}` }),
  });
  const data = await res.json();
  if (!data.access_token) throw new Error('OAuth failed: ' + JSON.stringify(data));
  return data.access_token;
}

async function api(token, method, endpoint, body) {
  const res = await fetch(`https://www.googleapis.com/calendar/v3${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`${method} ${endpoint} -> ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const existing = fs.existsSync(OUT_FILE) ? JSON.parse(fs.readFileSync(OUT_FILE, 'utf8')) : {};
const token = await getToken();

// Also inspect existing calendars in the service account in case calendars.json was cleared
const list = await api(token, 'GET', '/users/me/calendarList?maxResults=250');
const bySlugInDesc = {};
for (const item of list.items || []) {
  const m = (item.description || '').match(/ORCA slug:\s*([a-zA-Z0-9_-]+)/);
  if (m) bySlugInDesc[m[1]] = item.id;
}

const slugs = Object.keys(BOATS).filter((s) => !ONLY.size || ONLY.has(s));
let created = 0, linked = 0;

const saveMap = () => {
  const sorted = Object.fromEntries(Object.keys(existing).sort().map((k) => [k, existing[k]]));
  fs.writeFileSync(OUT_FILE, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
};

for (const slug of slugs) {
  const title = (EXTRACTED[slug]?.ar?.title || slug).replace(/\s*\([^()]+\)\s*$/, '').trim();
  const summary = `ORCA — ${title}`;
  let calId = existing[slug] || bySlugInDesc[slug];

  if (!calId) {
    if (SYNC_ONLY) continue;
    const cal = await api(token, 'POST', '/calendars', {
      summary,
      description: `ORCA slug: ${slug} | https://bookorca.com/boats/${slug}`,
      timeZone: 'Asia/Riyadh',
    });
    calId = cal.id;
    created++;
    await sleep(150);
  } else {
    linked++;
  }

  if (!SYNC_ONLY) {
    // Ensure owner email has full owner access
    await api(token, 'POST', `/calendars/${encodeURIComponent(calId)}/acl?sendNotifications=false`, {
      role: 'owner',
      scope: { type: 'user', value: OWNER_EMAIL },
    });
  }

  existing[slug] = calId;
  saveMap();
  console.log(`${created + linked}/${slugs.length}  ${slug.padEnd(20)} ${summary} -> ${calId}`);
  if (!SYNC_ONLY) await sleep(120);
}

saveMap();
console.log(`\nDone: ${created} created, ${linked} reused. Saved ${Object.keys(existing).length} calendars to ${path.relative(process.cwd(), OUT_FILE)}.`);
