#!/usr/bin/env node
/**
 * Creates the three Pavurio Pro products in App Store Connect with the IDs RevenueCat already has. Safe to re-run.
 * Same environment variables as app-store.mjs.   node tools/store/app-store-iap.mjs [products|prices|status]
 */
import { asc } from './app-store.mjs';

const APP = '6845113402';
const GROUP = 'Pavurio Pro';
const L = {
  'en-US': { group: 'Pavurio Pro', yearly: ['Pavurio Pro Yearly', 'All of Pavurio Pro, billed once a year'], monthly: ['Pavurio Pro Monthly', 'All of Pavurio Pro, billed every month'], lifetime: ['Pavurio Pro Lifetime', 'All of Pavurio Pro, one payment, forever'] },
  'fr-FR': { group: 'Pavurio Pro', yearly: ['Pavurio Pro annuel', 'Tout Pavurio Pro, facturé une fois par an'], monthly: ['Pavurio Pro mensuel', 'Tout Pavurio Pro, facturé chaque mois'], lifetime: ['Pavurio Pro à vie', 'Tout Pavurio Pro, un seul paiement'] },
  'es-ES': { group: 'Pavurio Pro', yearly: ['Pavurio Pro anual', 'Todo Pavurio Pro, un pago al año'], monthly: ['Pavurio Pro mensual', 'Todo Pavurio Pro, un pago al mes'], lifetime: ['Pavurio Pro de por vida', 'Todo Pavurio Pro, un único pago'] },
  'pt-BR': { group: 'Pavurio Pro', yearly: ['Pavurio Pro anual', 'Todo o Pavurio Pro, cobrado uma vez por ano'], monthly: ['Pavurio Pro mensal', 'Todo o Pavurio Pro, cobrado todo mês'], lifetime: ['Pavurio Pro vitalício', 'Todo o Pavurio Pro, pagamento único'] },
  'pt-PT': { group: 'Pavurio Pro', yearly: ['Pavurio Pro anual', 'Todo o Pavurio Pro, pago uma vez por ano'], monthly: ['Pavurio Pro mensal', 'Todo o Pavurio Pro, pago todos os meses'], lifetime: ['Pavurio Pro vitalício', 'Todo o Pavurio Pro, pagamento único'] },
};
const SUBS = [
  { key: 'yearly', productId: 'pavurio_pro_yearly', name: 'Pavurio Pro Yearly', subscriptionPeriod: 'ONE_YEAR', groupLevel: 1 },
  { key: 'monthly', productId: 'pavurio_pro_monthly', name: 'Pavurio Pro Monthly', subscriptionPeriod: 'ONE_MONTH', groupLevel: 1 },
];
const NOTE = 'Unlocks Pavurio Pro (realistic coats, more pets, monthly stories, all care tips, full history). Open Settings → Pavurio Pro to see the paywall.';

async function ensure(listUrl, match, create) {
  const found = (await asc('GET', listUrl)).data.find(match);
  if (found) return found;
  return (await create()).data;
}

async function products() {
  const group = await ensure(`/v1/apps/${APP}/subscriptionGroups?limit=50`, (g) => g.attributes.referenceName === GROUP,
    () => asc('POST', '/v1/subscriptionGroups', { data: { type: 'subscriptionGroups', attributes: { referenceName: GROUP }, relationships: { app: { data: { type: 'apps', id: APP } } } } }));
  console.log('group', group.id);
  const gl = (await asc('GET', `/v1/subscriptionGroups/${group.id}/subscriptionGroupLocalizations?limit=50`)).data;
  for (const [locale, t] of Object.entries(L)) if (!gl.find((x) => x.attributes.locale === locale))
    await asc('POST', '/v1/subscriptionGroupLocalizations', { data: { type: 'subscriptionGroupLocalizations', attributes: { locale, name: t.group, customAppName: 'Pavurio' }, relationships: { subscriptionGroup: { data: { type: 'subscriptionGroups', id: group.id } } } } });
  for (const s of SUBS) {
    const sub = await ensure(`/v1/subscriptionGroups/${group.id}/subscriptions?limit=50`, (x) => x.attributes.productId === s.productId,
      () => asc('POST', '/v1/subscriptions', { data: { type: 'subscriptions', attributes: { name: s.name, productId: s.productId, subscriptionPeriod: s.subscriptionPeriod, groupLevel: s.groupLevel, familySharable: false, reviewNote: NOTE }, relationships: { group: { data: { type: 'subscriptionGroups', id: group.id } } } } }));
    console.log(s.productId, sub.id, sub.attributes.state);
    const sl = (await asc('GET', `/v1/subscriptions/${sub.id}/subscriptionLocalizations?limit=50`)).data;
    for (const [locale, t] of Object.entries(L)) if (!sl.find((x) => x.attributes.locale === locale))
      await asc('POST', '/v1/subscriptionLocalizations', { data: { type: 'subscriptionLocalizations', attributes: { locale, name: t[s.key][0], description: t[s.key][1] }, relationships: { subscription: { data: { type: 'subscriptions', id: sub.id } } } } });
  }
  const iap = await ensure(`/v1/apps/${APP}/inAppPurchasesV2?limit=50`, (x) => x.attributes.productId === 'pavurio_pro_lifetime',
    () => asc('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes: { name: 'Pavurio Pro Lifetime', productId: 'pavurio_pro_lifetime', inAppPurchaseType: 'NON_CONSUMABLE', familySharable: false, reviewNote: NOTE }, relationships: { app: { data: { type: 'apps', id: APP } } } } }));
  console.log('pavurio_pro_lifetime', iap.id, iap.attributes.state);
  const il = (await asc('GET', `/v2/inAppPurchases/${iap.id}/inAppPurchaseLocalizations?limit=50`)).data;
  for (const [locale, t] of Object.entries(L)) if (!il.find((x) => x.attributes.locale === locale))
    await asc('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name: t.lifetime[0], description: t.lifetime[1] }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap.id } } } } });
}

// Morocco's storefront is billed in USD: these mirror the 229 / 39 / 549 MAD charged on the other store.
const MAR_USD = { pavurio_pro_yearly: '22.99', pavurio_pro_monthly: '3.99', pavurio_pro_lifetime: '54.99' };
// Owner-approved base prices (docs/store/LISTING.md). Other storefronts use Apple's equalised price from the USD base.
const PRICES = {
  pavurio_pro_yearly: { USD: '39.99', EUR: '34.99', GBP: '29.99', MAD: '229.00' },
  pavurio_pro_monthly: { USD: '6.99', EUR: '5.99', GBP: '4.99', MAD: '39.00' },
  pavurio_pro_lifetime: { USD: '89.99', EUR: '79.99', GBP: '69.99', MAD: '549.00' },
};

async function all(url) {
  const out = [];
  for (let next = url; next; ) { const r = await asc('GET', next); out.push(...r.data); next = r.links?.next; }
  return out;
}
const same = (a, b) => Number(a) === Number(b);

async function prices(only) {
  const territories = await all('/v1/territories?limit=200');
  const cur = Object.fromEntries(territories.map((t) => [t.id, t.attributes.currency]));
  const group = (await asc('GET', `/v1/apps/${APP}/subscriptionGroups?limit=50`)).data.find((g) => g.attributes.referenceName === GROUP);
  const subs = (await asc('GET', `/v1/subscriptionGroups/${group.id}/subscriptions?limit=50`)).data;
  for (const sub of only === 'lifetime' ? [] : subs) {
    const want = PRICES[sub.attributes.productId];
    await asc('POST', '/v1/subscriptionAvailabilities', { data: { type: 'subscriptionAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { subscription: { data: { type: 'subscriptions', id: sub.id } }, availableTerritories: { data: territories.map((t) => ({ type: 'territories', id: t.id })) } } } });
    const have = new Set((await all(`/v1/subscriptions/${sub.id}/prices?include=territory&limit=200`)).map((p) => p.relationships.territory.data.id));
    const usa = (await all(`/v1/subscriptions/${sub.id}/pricePoints?filter[territory]=USA&limit=200`)).find((p) => same(p.attributes.customerPrice, want.USD));
    const eq = Object.fromEntries((await all(`/v1/subscriptionPricePoints/${usa.id}/equalizations?include=territory&limit=200`)).map((p) => [p.relationships.territory.data.id, p]));
    eq.USA = usa;
    const table = [];
    for (const t of territories) {
      let point = eq[t.id];
      const exact = t.id === 'MAR' ? MAR_USD[sub.attributes.productId] : want[cur[t.id]];
      if (exact && t.id !== 'USA' && (t.id === 'MAR' || ['EUR', 'GBP', 'MAD'].includes(cur[t.id]))) {
        const pts = await all(`/v1/subscriptions/${sub.id}/pricePoints?filter[territory]=${t.id}&limit=200`);
        point = pts.find((p) => same(p.attributes.customerPrice, exact)) ?? point;
      }
      if (!point) { console.log('  no price point for', t.id); continue; }
      if (['USA', 'FRA', 'GBR', 'MAR', 'ESP', 'BRA', 'PRT', 'DEU', 'CAN'].includes(t.id)) table.push(`${t.id} ${point.attributes.customerPrice} ${cur[t.id]}`);
      if (have.has(t.id)) continue;
      await asc('POST', '/v1/subscriptionPrices', { data: { type: 'subscriptionPrices', attributes: { startDate: null, preserveCurrentPrice: false }, relationships: { subscription: { data: { type: 'subscriptions', id: sub.id } }, subscriptionPricePoint: { data: { type: 'subscriptionPricePoints', id: point.id } }, territory: { data: { type: 'territories', id: t.id } } } } });
    }
    console.log(sub.attributes.productId, table.join(' | '));
    if (sub.attributes.productId === 'pavurio_pro_yearly') {
      const offers = new Set((await all(`/v1/subscriptions/${sub.id}/introductoryOffers?include=territory&limit=200`)).map((o) => o.relationships.territory?.data?.id));
      for (const t of territories) if (!offers.has(t.id))
        await asc('POST', '/v1/subscriptionIntroductoryOffers', { data: { type: 'subscriptionIntroductoryOffers', attributes: { duration: 'ONE_WEEK', offerMode: 'FREE_TRIAL', numberOfPeriods: 1, startDate: null, endDate: null }, relationships: { subscription: { data: { type: 'subscriptions', id: sub.id } }, territory: { data: { type: 'territories', id: t.id } } } } });
      console.log('  7-day free trial set in', territories.length, 'territories');
    }
  }
  const iap = (await asc('GET', `/v1/apps/${APP}/inAppPurchasesV2?limit=50`)).data.find((x) => x.attributes.productId === 'pavurio_pro_lifetime');
  const want = PRICES.pavurio_pro_lifetime;
  await asc('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: iap.id } }, availableTerritories: { data: territories.map((t) => ({ type: 'territories', id: t.id })) } } } });
  const manual = [];
  for (const t of territories) {
    const exact = t.id === 'USA' ? want.USD : t.id === 'MAR' ? MAR_USD.pavurio_pro_lifetime : ['EUR', 'GBP', 'MAD'].includes(cur[t.id]) ? want[cur[t.id]] : null;
    if (!exact) continue;
    const pt = (await all(`/v2/inAppPurchases/${iap.id}/pricePoints?filter[territory]=${t.id}&limit=200`)).find((p) => same(p.attributes.customerPrice, exact));
    if (pt) manual.push({ territory: t.id, point: pt.id }); else console.log('  lifetime: no exact point in', t.id);
  }
  await asc('POST', '/v1/inAppPurchasePriceSchedules', {
    data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: iap.id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: manual.map((m, i) => ({ type: 'inAppPurchasePrices', id: `\${p${i}}` })) } } },
    included: manual.map((m, i) => ({ type: 'inAppPurchasePrices', id: `\${p${i}}`, attributes: { startDate: null }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap.id } }, inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: m.point } } } })),
  });
  console.log('pavurio_pro_lifetime priced: USD base +', manual.length - 1, 'manual storefronts');
}

async function status() {
  for (const g of (await asc('GET', `/v1/apps/${APP}/subscriptionGroups?include=subscriptions&limit=50`)).included ?? []) console.log(g.attributes.productId, g.id, g.attributes.state);
  for (const i of (await asc('GET', `/v1/apps/${APP}/inAppPurchasesV2?limit=50`)).data) console.log(i.attributes.productId, i.id, i.attributes.state);
}

await ({ products, prices, status }[process.argv[2] ?? 'status'])(process.argv[3]);
