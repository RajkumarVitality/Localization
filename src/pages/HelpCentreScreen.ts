import { MobileSession } from '../utils/Mobile Utils_Scrolll_Xpath_Timeout.js';
import { BaseScreen } from './BaseScreen.js';
import { expectedText, mobileElements } from './mobileElements.js';

export class HelpCentreScreen extends BaseScreen {
  constructor(session: MobileSession) {
    super(session);
  }

  openExclusiveBenefits(): Promise<void> {
    const locator = mobileElements.HelpCentreScreen.exclusiveBenefits;
    return this.scrollAndClick(locator.android, locator.ios, 10);
  }

  openDiscountedHotels(): Promise<void> {
    const locator = mobileElements.HelpCentreScreen.discountedHotels;
    return this.scrollAndClick(locator.android, locator.ios, 10);
  }

  async assertMembershipYearQuestion(): Promise<void> {
    const locator = mobileElements.HelpCentreScreen.membershipYearQuestion;
    await this.assertTextContains(await this.element(locator.android, locator.ios), expectedText(locator));
  }
}
