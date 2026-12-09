// Uploads the App Store screenshots in docs/store/screenshots/app-store/<display>/ to every
// localisation of the editable App Store version. Same seven panels as the Play listing,
// in the same order, for every language. Replaces whatever is in the set.
//
//   ASC_KEY_ID=… ASC_ISSUER_ID=… ASC_KEY_PATH=… node tools/store/app-store-screenshots.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { asc } from './app-store.mjs';

const cfg = JSON.parse(readFileSync('docs/store/app-store.json', 'utf8'));
const SETS = { 'iphone-6.9': 'APP_IPHONE_67' };
const ROOT = 'docs/store/screenshots/app-store';

const versions = await asc('GET', `/v1/apps/${cfg.app.ascAppId}/appStoreVersions?filter[platform]=IOS&filter[appStoreState]=PREPARE_FOR_SUBMISSION,REJECTED,DEVELOPER_REJECTED,METADATA_REJECTED`);
const version = versions.data[0];
if (!version) throw new Error('No editable App Store version');
const locs = await asc('GET', `/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations?limit=50`);

for (const loc of locs.data) {
  for (const [dir, type] of Object.entries(SETS)) {
    const files = readdirSync(join(ROOT, dir)).filter((f) => /\.(png|jpe?g)$/.test(f)).sort();
    const sets = await asc('GET', `/v1/appStoreVersionLocalizations/${loc.id}/appScreenshotSets?limit=50`);
    let set = sets.data.find((s) => s.attributes.screenshotDisplayType === type);
    if (!set) {
      set = (await asc('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: type }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } })).data;
    }
    const old = await asc('GET', `/v1/appScreenshotSets/${set.id}/appScreenshots?limit=50`);
    for (const s of old.data) await asc('DELETE', `/v1/appScreenshots/${s.id}`);
    const ids = [];
    for (const f of files) {
      const buf = readFileSync(join(ROOT, dir, f));
      const shot = (await asc('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName: f, fileSize: buf.length }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } } })).data;
      for (const op of shot.attributes.uploadOperations) {
        const res = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: buf.subarray(op.offset, op.offset + op.length) });
        if (!res.ok) throw new Error(`upload ${f} → ${res.status}`);
      }
      await asc('PATCH', `/v1/appScreenshots/${shot.id}`, { data: { type: 'appScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(buf).digest('hex') } } });
      ids.push(shot.id);
    }
    await asc('PATCH', `/v1/appScreenshotSets/${set.id}/relationships/appScreenshots`, { data: ids.map((id) => ({ type: 'appScreenshots', id })) });
    console.log(`${loc.attributes.locale} ${type}: ${files.length} uploaded`);
  }
}
