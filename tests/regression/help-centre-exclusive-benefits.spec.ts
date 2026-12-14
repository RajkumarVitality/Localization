import { executionReporter } from '../../src/utils/ExecutionReporter.js';
import { assertTestAccountReady, testAccounts } from '../helpers/user_helpers/TestUser.js';
import { loginToHome } from '../helpers/genericFlow.js';

describe('Help Centre exclusive benefits FAQ', () => {
  before('verify pre-session member account', assertTestAccountReady);

  it('validates the discounted hotel bookings membership-year question', async () => {
    const { homeScreen } = await loginToHome(testAccounts.member);
    const profileScreen = await homeScreen.openProfileTab();
    await profileScreen.assertHeaderVisible();
    executionReporter.log('Validated profile header.');

    const settingsScreen = await profileScreen.openSettings();
    await settingsScreen.assertLoaded();
    const helpCentre = await settingsScreen.openHelpCentre();
    executionReporter.log('Opened Help Centre.');

    await helpCentre.openExclusiveBenefits();
    executionReporter.log('Opened Exclusive benefits.');
    await helpCentre.openDiscountedHotels();
    executionReporter.log('Opened Discounted hotel bookings.');
    await helpCentre.assertMembershipYearQuestion();
    executionReporter.log('Validated the membership-year question.');
    await executionReporter.captureScreenshot('exclusive-benefits-faq');
  });
});
