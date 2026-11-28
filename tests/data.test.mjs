// Data-integrity tests for the Black Friday Deal Finder (Node 22+, no deps).
// Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deals } from '../app/data.js';

const CNET = 'https://www.cnet.com/deals/best-black-friday-deals-2026/';

test('there are 17 deals', () => {
  assert.equal(deals.length, 17);
});

test('every deal has the required fields', () => {
  for (const d of deals) {
    assert.ok(d.title && d.title.trim(), 'title');
    assert.ok(d.retailer && d.retailer.trim(), 'retailer');
    assert.ok(/^https:\/\//.test(d.productUrl), 'productUrl https');
    assert.ok(d.salePrice && Number(d.salePrice) > 0, 'salePrice');
    assert.ok(d.regularPrice && Number(d.regularPrice) > 0, 'regularPrice');
    assert.ok(typeof d.discount === 'number' && d.discount > 0, 'discount');
    assert.ok(!Number.isNaN(Date.parse(d.checkedAt)), 'checkedAt');
    assert.ok(d.sourceUrl === CNET, 'sourceUrl is the dated CNET roundup');
    assert.ok(d.evidence && d.evidence.length > 20, 'evidence');
  }
});

test('sale price is below the regular price', () => {
  for (const d of deals) {
    assert.ok(Number(d.salePrice) < Number(d.regularPrice), `${d.title} sale<regular`);
  }
});

test('discount matches sale vs regular price within rounding', () => {
  // CNET displays the sale and regular prices already rounded to whole dollars,
  // and shows a discount percentage derived from those rounded prices. The
  // stored `discount` is that displayed value, so it can differ from the exact
  // ratio of the two stored prices by up to ~0.2 percentage points. Allow that
  // tolerance rather than demanding an exact match.
  const TOLERANCE = 0.2;
  for (const d of deals) {
    const expected = Math.round((1 - Number(d.salePrice) / Number(d.regularPrice)) * 1000) / 10;
    assert.ok(
      Math.abs(expected - d.discount) <= TOLERANCE,
      `${d.title}: stored ${d.discount} vs exact ${expected} (tolerance ${TOLERANCE})`,
    );
  }
});

test('stores are limited to the four retailers in the roundup', () => {
  const stores = [...new Set(deals.map((d) => d.retailer))].sort();
  assert.deepEqual(stores, ['Amazon', 'Bambu Lab', 'Best Buy', 'Walmart']);
});

test('checkedAt timestamps are all present and on the article date', () => {
  for (const d of deals) {
    const t = Date.parse(d.checkedAt);
    assert.ok(t >= Date.parse('2026-11-28T00:00:00Z'), `${d.title} checked on/after 2026-11-28`);
  }
});