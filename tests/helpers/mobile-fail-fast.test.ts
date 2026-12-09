import assert from 'node:assert/strict';
import {test} from 'node:test';
import {_setGlobal} from '@wdio/globals';
import {LoginScreen} from '../../src/pages/LoginScreen.js';
import {expectedText, mobileElements} from '../../src/pages/mobileElements.js';
import {MobileSession, RequiredMobileElementError} from '../../src/utils/Mobile Utils_Scrolll_Xpath_Timeout.js';
import {BaseScreen} from '../../src/pages/BaseScreen.js';
import {MHAQuestionsScreen} from '../../src/pages/MHAQuestionsScreen.js';
import {TestStats} from '@wdio/reporter';
import Mocha from 'mocha';

test('visibility timeout gets exactly one fresh lookup attempt', async t => {
  let lookups = 0;
  let clock = 0;
  t.mock.method(Date, 'now', () => ++clock);
  _setGlobal('$', async () => {
    lookups++;
    return {isDisplayed: async () => false};
  });
  await assert.rejects(new MobileSession('Android').waitForVisibleElement('~missing', 0),
    /Element was not visible/);
  assert.equal(lookups, 1);
});

for (const operation of ['lookup', 'visibility', 'click', 'type'] as const) {
  test(`${operation} aborts after the wait without retrying a missing element`, async t => {
    let clock = 0;
    let lookups = 0;
    let subsequentStep = false;
    let pauses = 0;
    t.mock.method(Date, 'now', () => clock);
    _setGlobal('browser', {
      pause: async () => {
        pauses++;
        clock += 250;
      },
    });
    _setGlobal('$', async () => {
      const lookup = ++lookups;
      const check = async () => {
        return operation === 'type' && lookup === 1;
      };
      return {
        isDisplayed: check, isExisting: check, click: async () => {
        }
      };
    });
    const session = new MobileSession('Android');
    const action = operation === 'lookup' ? () => session.waitForElement('~missing', 500)
      : operation === 'visibility' ? () => session.waitForVisibleElement('~missing', 500)
        : operation === 'click' ? () => session.clickElement('~missing')
          : () => session.typeIntoElement('~missing', 'value');
    await assert.rejects(async () => {
      await action();
      subsequentStep = true;
    }, RequiredMobileElementError);
    assert.equal(clock, operation === 'lookup' || operation === 'visibility' ? 500 : session.waitTimeout);
    assert.equal(pauses, clock / 250);
    assert.equal(subsequentStep, false);
    assert.equal(lookups, operation === 'type' ? 2 : 1);
  });
}

for (const platform of ['Android', 'iOS'] as const) {
  for (const failure of ['visibility', 'click', 'type'] as const) {
    for (const recovers of [false, true]) {
      test(`${platform} ${failure} retries once and ${recovers ? 'continues on recovery' : 'aborts on second failure'}`, async () => {
        const calls: string[] = [];
        let failures = 0;
        const shouldFail = () => ++failures === 1 || !recovers;
        _setGlobal('$', async () => ({
          isDisplayed: async () => {
            calls.push('visible');
            if (failure === 'visibility' && shouldFail()) throw new Error('Driver lookup failed');
            return true;
          },
          click: async () => {
            calls.push('click');
            if (failure === 'click' && shouldFail()) throw new Error('stale element reference');
          },
          setValue: async () => {
            calls.push('type');
            if (shouldFail()) throw new Error('stale element reference');
          },
        }));
        const session = new MobileSession(platform);
        const scenario = async () => {
          if (failure === 'type') {
            await session.typeIntoElement('~input', 'value');
          } else {
            await session.clickElement('~button');
          }
          calls.push('subsequent-step');
        };
        if (recovers) await scenario();
        else await assert.rejects(scenario, failure === 'visibility' ? /Driver lookup failed/ : /stale element reference/);
        const expected = failure === 'visibility' ? ['visible', 'visible', ...(recovers ? ['click'] : [])]
          : failure === 'type' ? ['visible', 'click', 'visible', 'type', 'visible', 'type']
            : ['visible', 'click', 'visible', 'click'];
        assert.deepEqual(calls, [...expected, ...(recovers ? ['subsequent-step'] : [])]);
        assert.equal(failures, 2);
      });
    }
  }
}

for (const platform of ['Android', 'iOS'] as const) {
  test(`${platform} assertion failure aborts without retrying`, async () => {
    let reads = 0;
    let subsequentStep = false;
    _setGlobal('$', async () => ({
      isDisplayed: async () => true,
      getAttribute: async () => {
        reads++;
        return reads === 1 ? 'Unexpected text' : expectedText(mobileElements.LoginScreen.hello);
      }
    }));
    await assert.rejects(async () => {
      await new LoginScreen(new MobileSession(platform)).assertHelloVisible();
      subsequentStep = true;
    }, /Mobile element text did not match/);
    assert.equal(reads, 1);
    assert.equal(subsequentStep, false);
  });
}

for (const platform of ['Android', 'iOS'] as const) {
  test(`${platform} text mismatch reports separate expected and actual values`, async () => {
    const expected = 'Have you ever been diagnosed with a mental health condition (MHC)?';
    const actual = 'Ben je ooit gediagnosticeerd met een mentale gezondheidsstoornis (MHC)?';
    let reads = 0;
    _setGlobal('$', async () => ({
      isDisplayed: async () => true,
      getAttribute: async (attribute: string) => {
        assert.equal(attribute, platform === 'iOS' ? 'label' : 'content-desc');
        reads++;
        return ` ${actual} `;
      }
    }));
    await assert.rejects(new MHAQuestionsScreen(new MobileSession(platform)).assertSectionName(expected), error => {
      assert.ok(error instanceof assert.AssertionError);
      assert.equal(error.expected, expected);
      assert.equal(error.actual, actual);
      const message = `Mobile element text did not match\nExpected: ${JSON.stringify(expected)}\nActual: ${JSON.stringify(actual)}`;
      assert.equal(error.message, message);

      const stats = new TestStats({
        type: 'test:fail', title: 'comparison', parent: 'suite', fullTitle: 'suite comparison',
        pending: false, cid: '0-0', specs: [], uid: 'comparison'
      });
      stats.fail([error]);
      assert.equal(stats.error?.message, message);
      return true;
    });
    assert.equal(reads, 1);
  });
}

for (const failure of ['assertion', 'missing element'] as const) {
  test(`Mocha continues to the next scenario after a ${failure} failure`, async () => {
    const calls: string[] = [];
    const mocha = new Mocha({ reporter: Mocha.reporters.Base, bail: false, retries: 0 });
    const suite = Mocha.Suite.create(mocha.suite, 'independent scenarios');
    suite.afterEach('cleanup', () => { calls.push('cleanup'); });
    suite.addTest(new Mocha.Test('fails', async () => {
      const session = new MobileSession('Android');
      if (failure === 'assertion') {
        await session.retryOnce('assertion', async () => assert.fail('assertion failed'));
      } else {
        _setGlobal('$', async () => ({ isDisplayed: async () => false }));
        await session.waitForVisibleElement('~missing', 0);
      }
      calls.push('unreachable');
    }));
    suite.addTest(new Mocha.Test('continues', () => {
      calls.push('next scenario');
    }));
    const failures = await new Promise<number>(resolve => mocha.run(resolve));
    assert.equal(failures, 1);
    assert.deepEqual(calls, ['cleanup', 'next scenario', 'cleanup']);
  });
}

test('optional visibility remains false and a later independent operation can succeed', async () => {
  _setGlobal('$', async () => ({ isDisplayed: async () => false }));
  const session = new MobileSession('Android');
  assert.equal(await session.isElementVisible('~optional', 0), false);
  await assert.rejects(session.waitForVisibleElement('~required', 0), RequiredMobileElementError);
  _setGlobal('$', async () => ({ isDisplayed: async () => true }));
  await session.waitForVisibleElement('~next-test', 0);
});

test('nested retry wrappers preserve the missing-element error without retrying', async () => {
  const session = new MobileSession('iOS');
  const missing = new RequiredMobileElementError('required element missing');
  let attempts = 0;
  await assert.rejects(session.retryOnce('outer assertion', () =>
    session.retryOnce('inner lookup', async () => {
      attempts++;
      throw missing;
    })), error => error === missing);
  assert.equal(attempts, 1);
});

test('scroll exhaustion aborts without repeating the scroll sequence', async t => {
  class Screen extends BaseScreen {
    constructor(session: MobileSession) {
      super(session);
    }

    run() {
      return this.scrollAndClick('~missing', '~missing', 2);
    }
  }

  const session = new MobileSession('Android');
  let lookups = 0;
  let swipes = 0;
  t.mock.method(session, 'findVisibleScrollTarget', async () => {
    lookups++;
    return undefined;
  });
  t.mock.method(session, 'scrollUp', async () => {
    swipes++;
  });
  await assert.rejects(new Screen(session).run(), RequiredMobileElementError);
  assert.equal(lookups, 2);
  assert.equal(swipes, 2);
});
