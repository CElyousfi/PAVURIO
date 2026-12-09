#!/usr/bin/env node
/**
 * Pushes the App Store listing in docs/store/app-store.json to App Store Connect. Safe to re-run.
 *
 *   ASC_KEY_ID=… ASC_ISSUER_ID=… ASC_KEY_PATH=~/.appstoreconnect/private_keys/AuthKey_….p8 \
 *     node tools/store/app-store.mjs check|push|status
 *
 * check   length limits only, no network
 * push    version text, app info (name, subtitle, privacy URL), categories, copyright
 * status  what App Store Connect has now
 * The key never lives in the repo: only its path and IDs come from the environment.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/store/app-store.json'), 'utf8'));
const LIMITS = { name: 30, subtitle: 30, keywords: 100, promotionalText: 170, description: 4000 };

function token() {
  const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH } = process.env;
  if (!ASC_KEY_ID || !ASC_ISSUER_ID || !ASC_KEY_PATH) throw new Error('Set ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_PATH');
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = `${b({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' })}.${b({ iss: ASC_ISSUER_ID, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' })}`;
  const key = fs.readFileSync(ASC_KEY_PATH.replace(/^~/, process.env.HOME));
  return `${head}.${crypto.sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}

export async function asc(method, url, data) {
  const res = await fetch(url.startsWith('http') ? url : `https://api.appstoreconnect.apple.com${url}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status} ${JSON.stringify(json.errors?.map((e) => e.detail) ?? json)}`);
  return json;
}

function check() {
  let bad = 0;
  for (const [locale, l] of Object.entries(CFG.locales)) {
    for (const [field, max] of Object.entries(LIMITS)) {
      const n = [...l[field]].length;
      if (n > max) { bad++; console.error(`✗ ${locale} ${field}: ${n} > ${max}`); }
    }
    if (/google|android/i.test(JSON.stringify(l))) { bad++; console.error(`✗ ${locale}: mentions another platform`); }
  }
  if (bad) process.exit(1);
  console.log(`✓ ${Object.keys(CFG.locales).length} locales within limits`);
}

async function upsertLocalizations(listUrl, type, parent, fields) {
  const have = (await asc('GET', `${listUrl}?limit=200`)).data;
  for (const [locale, l] of Object.entries(CFG.locales)) {
    const attributes = Object.fromEntries(fields.map((f) => [f, l[f]]));
    const found = have.find((x) => x.attributes.locale === locale);
    if (found) await asc('PATCH', `/v1/${type}/${found.id}`, { data: { type, id: found.id, attributes } });
    else await asc('POST', `/v1/${type}`, { data: { type, attributes: { locale, ...attributes }, relationships: { [parent.rel]: { data: { type: parent.type, id: parent.id } } } } });
    console.log(`  ${found ? 'updated' : 'created'} ${type} ${locale}`);
  }
}

async function ids() {
  const app = CFG.app.ascAppId;
  const versions = (await asc('GET', `/v1/apps/${app}/appStoreVersions?filter[platform]=IOS&limit=5`)).data;
  const version = versions.find((v) => !['READY_FOR_SALE', 'REPLACED_WITH_NEW_VERSION'].includes(v.attributes.appStoreState)) ?? versions[0];
  const infos = (await asc('GET', `/v1/apps/${app}/appInfos`)).data;
  const info = infos.find((i) => i.attributes.state !== 'READY_FOR_DISTRIBUTION') ?? infos[0];
  return { app, version, info };
}

async function push() {
  check();
  const { version, info } = await ids();
  if (version.attributes.versionString !== CFG.app.version || version.attributes.copyright !== CFG.app.copyright) {
    await asc('PATCH', `/v1/appStoreVersions/${version.id}`, { data: { type: 'appStoreVersions', id: version.id, attributes: { versionString: CFG.app.version, copyright: CFG.app.copyright } } });
    console.log(`  version → ${CFG.app.version}, copyright set`);
  }
  await asc('PATCH', `/v1/appInfos/${info.id}`, {
    data: {
      type: 'appInfos', id: info.id,
      relationships: {
        primaryCategory: { data: { type: 'appCategories', id: CFG.app.primaryCategory } },
        secondaryCategory: { data: { type: 'appCategories', id: CFG.app.secondaryCategory } },
      },
    },
  });
  console.log('  categories set');
  await upsertLocalizations(`/v1/appInfos/${info.id}/appInfoLocalizations`, 'appInfoLocalizations', { rel: 'appInfo', type: 'appInfos', id: info.id }, ['name', 'subtitle', 'privacyPolicyUrl']);
  await upsertLocalizations(`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`, 'appStoreVersionLocalizations', { rel: 'appStoreVersion', type: 'appStoreVersions', id: version.id }, ['description', 'keywords', 'promotionalText', 'supportUrl', 'marketingUrl']);
  console.log('✓ pushed');
}

async function status() {
  const { version, info } = await ids();
  console.log(`version ${version.attributes.versionString}: ${version.attributes.appStoreState}`);
  for (const l of (await asc('GET', `/v1/appInfos/${info.id}/appInfoLocalizations`)).data) console.log(`  ${l.attributes.locale}: ${l.attributes.name} | ${l.attributes.subtitle}`);
}

const cmd = process.argv[2];
if (import.meta.url === `file://${process.argv[1]}`) {
  await ({ check, push, status }[cmd] ?? (() => { console.error('usage: app-store.mjs check|push|status'); process.exit(2); }))();
}
