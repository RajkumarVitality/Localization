import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expectedText, loadMobileElementCatalog } from '../../src/pages/mobileElements.js';
import { initializeTestAccountsForSpecs } from './user_helpers/TestUser.js';

test('exclusive benefits uses the supplied Android selectors and question text', () => {
  const catalog = loadMobileElementCatalog('9998');
  assert.match(catalog.HelpCentreScreen.exclusiveBenefits.android!, /vg_category_card_title_.*Exclusive benefits/);
  assert.match(catalog.HelpCentreScreen.discountedHotels.android!, /vg_list_item_question.*Discounted hotel bookings/);
  assert.match(catalog.HelpCentreScreen.membershipYearQuestion.android!, /vg_expansion_tile_question/);
  assert.equal(expectedText(catalog.HelpCentreScreen.membershipYearQuestion),
    '<p>Do I have to book accommodation for my current membership year?&nbsp;</p>');
  assert.equal(catalog.HelpCentreScreen.membershipYearQuestion.ios, undefined);
});

test('exclusive benefits rejects unsupported tenant or platform before provisioning', async t => {
  const keys = ['VG_ENVIRONMENT', 'VG_MDEV_TENANT_NUMBER', 'PLATFORM'] as const;
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  process.env.VG_ENVIRONMENT = 'mdev';
  const spec = ['./tests/regression/help-centre-exclusive-benefits.spec.ts'];
  process.env.VG_MDEV_TENANT_NUMBER = '34';
  process.env.PLATFORM = 'Android';
  await assert.rejects(initializeTestAccountsForSpecs(spec), /requires tenant 9998 and Android/);
  process.env.VG_MDEV_TENANT_NUMBER = '9998';
  process.env.PLATFORM = 'iOS';
  await assert.rejects(initializeTestAccountsForSpecs(spec), /requires tenant 9998 and Android/);
});
