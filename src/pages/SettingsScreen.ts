import { MobileSession } from '../utils/Mobile Utils_Scrolll_Xpath_Timeout.js';
import { BaseScreen } from './BaseScreen.js';
import { HelpCentreScreen } from './HelpCentreScreen.js';
import { expectedText, mobileElements } from './mobileElements.js';

export class SettingsScreen extends BaseScreen {
  constructor(session: MobileSession) {
    super(session);
  }

  async assertLoaded(): Promise<void> {
    const heading = await this.element(mobileElements.SettingsScreen.heading.android, mobileElements.SettingsScreen.heading.ios);
    await this.assertCondition(() => heading.isDisplayed(), 'Settings heading was not displayed');
  }

  scrollToLogoutAndTap(): Promise<void> {
    return this.scrollAndClick(mobileElements.SettingsScreen.logout.android, mobileElements.SettingsScreen.logout.ios, 10);
  }

  async assertLogoutConfirmation(): Promise<void> {
    await this.assertTextEquals(
      await this.element(mobileElements.SettingsScreen.logoutConfirmation.android, mobileElements.SettingsScreen.logoutConfirmation.ios),
      expectedText(mobileElements.SettingsScreen.logoutConfirmation)
    );
  }

  confirmLogout(): Promise<void> {
    return this.click(mobileElements.SettingsScreen.confirmLogout.android, mobileElements.SettingsScreen.confirmLogout.ios);
  }

  async openHelpCentre(): Promise<HelpCentreScreen> {
    await this.scrollAndClick(mobileElements.SettingsScreen.helpCentre.android, mobileElements.SettingsScreen.helpCentre.ios, 10);
    return new HelpCentreScreen(this.session);
  }
}
