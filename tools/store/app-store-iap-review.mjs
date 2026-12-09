// Attaches the paywall capture as the App Review screenshot of the two subscriptions and the lifetime purchase.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { asc } from './app-store.mjs';

const FILE = 'docs/store/screenshots/app-store/review/paywall.png';
const buf = readFileSync(FILE);
const targets = [
  ['subscriptionAppStoreReviewScreenshots', 'subscription', 'subscriptions', '6845114457'],
  ['subscriptionAppStoreReviewScreenshots', 'subscription', 'subscriptions', '6845114556'],
  ['inAppPurchaseAppStoreReviewScreenshots', 'inAppPurchaseV2', 'inAppPurchases', '6845114717'],
];
for (const [type, rel, relType, id] of targets) {
  const shot = (await asc('POST', `/v1/${type}`, { data: { type, attributes: { fileName: 'paywall.png', fileSize: buf.length }, relationships: { [rel]: { data: { type: relType, id } } } } })).data;
  for (const op of shot.attributes.uploadOperations) {
    const res = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: buf.subarray(op.offset, op.offset + op.length) });
    if (!res.ok) throw new Error(`upload → ${res.status}`);
  }
  await asc('PATCH', `/v1/${type}/${shot.id}`, { data: { type, id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(buf).digest('hex') } } });
  console.log(id, 'review screenshot uploaded');
}
