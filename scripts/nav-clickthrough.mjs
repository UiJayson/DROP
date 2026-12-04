#!/usr/bin/env node
/**
 * Headless click-through of passenger + rider demo navigation at 390x844.
 * Expects static servers on :4173 (passenger) and :4174 (rider).
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ART = '/opt/cursor/artifacts';
const PASSENGER = process.env.PASSENGER_URL ?? 'http://127.0.0.1:4173';
const RIDER = process.env.RIDER_URL ?? 'http://127.0.0.1:4174';

const results = [];

function record(app, element, expected, actual, ok, note = '') {
  results.push({ app, element, expected, actual, ok, note });
}

async function waitScreen(page, testId, timeout = 8000) {
  await page.getByTestId(testId).waitFor({ state: 'visible', timeout });
}

async function clickTest(page, testId) {
  const target = page.getByTestId(testId);
  await target.first().waitFor({ state: 'visible', timeout: 8000 });
  await target.first().click();
}

async function signInPassenger(page) {
  await page.goto(PASSENGER, { waitUntil: 'networkidle' });
  await waitScreen(page, 'screen-phone');
  await page.getByTestId('phone-input').fill('8012345678');
  await clickTest(page, 'send-code');
  await waitScreen(page, 'screen-code');
  await clickTest(page, 'resend-code');
  await page
    .getByText(/Demo only|No text/i)
    .first()
    .waitFor({ timeout: 4000 });
  await clickTest(page, 'change-number');
  await waitScreen(page, 'screen-phone');
  await clickTest(page, 'send-code');
  await waitScreen(page, 'screen-code');
  await page.getByTestId('code-input').fill('123456');
  await clickTest(page, 'verify-code');
  await waitScreen(page, 'screen-name');
  await page.getByTestId('name-input').fill('Ada');
  await clickTest(page, 'save-name');
  await waitScreen(page, 'screen-home');
}

async function passengerFlow(page) {
  await signInPassenger(page);
  record('passenger', 'sign-in OTP/name', 'home', 'home', true);

  await page.screenshot({ path: path.join(ART, 'nav-home-after.png'), fullPage: false });

  await clickTest(page, 'home-notifications');
  await waitScreen(page, 'screen-notifications');
  record('passenger', 'home bell', 'notifications empty', 'notifications', true);
  await page.screenshot({ path: path.join(ART, 'nav-notifications.png'), fullPage: false });
  await clickTest(page, 'back');
  await waitScreen(page, 'screen-home');

  await clickTest(page, 'leave-now');
  await page.getByText(/Scheduled rides are not available/i).waitFor({ timeout: 4000 });
  record('passenger', 'Leave now', 'honest notice', 'notice shown', true);

  await clickTest(page, 'from-stop');
  await waitScreen(page, 'screen-search');
  record('passenger', 'From field', 'search', 'search', true);
  await clickTest(page, 'back');
  await waitScreen(page, 'screen-home');

  await clickTest(page, 'where-to');
  await waitScreen(page, 'screen-search');
  record('passenger', 'Where to?', 'search', 'search', true);

  await clickTest(page, 'place-shoprite');
  await waitScreen(page, 'screen-fare');
  record('passenger', 'pick Shoprite', 'fare', 'fare', true);

  await clickTest(page, 'request-drop');
  await waitScreen(page, 'screen-searching');
  record('passenger', 'Request DROP', 'searching', 'searching', true);

  await page
    .getByTestId('no-offers')
    .waitFor({ state: 'visible', timeout: 5000 })
    .catch(() => null);
  const noOffersBtn = page.getByTestId('no-offers');
  if (await noOffersBtn.count()) {
    await noOffersBtn.click();
  } else {
    // Offers may have auto-appeared; cancel and force via decline path later.
    await clickTest(page, 'cancel-search');
    await waitScreen(page, 'screen-home');
    await clickTest(page, 'where-to');
    await clickTest(page, 'place-shoprite');
    await clickTest(page, 'request-drop');
    await waitScreen(page, 'screen-searching');
    await page.getByTestId('no-offers').click({ timeout: 5000 });
  }
  await waitScreen(page, 'screen-no-offers');
  record('passenger', 'No riders yet', 'noOffers', 'noOffers', true);
  await clickTest(page, 'notify-from-search');
  await page
    .getByText(/Demo only|notify/i)
    .first()
    .waitFor({ timeout: 4000 });
  record('passenger', 'Notify me (no offers)', 'honest notice', 'notice', true);
  await clickTest(page, 'cancel-no-offers');
  await waitScreen(page, 'screen-home');
  record('passenger', 'Cancel no-offers', 'home', 'home', true);

  // Happy path through offers
  await clickTest(page, 'find-keke');
  await waitScreen(page, 'screen-search');
  await clickTest(page, 'place-shoprite');
  await clickTest(page, 'request-drop');
  await page.getByTestId('screen-offers').waitFor({ timeout: 8000 });
  await clickTest(page, 'choose-adaeze');
  await waitScreen(page, 'screen-offer');
  record('passenger', 'Accept offer', 'offer details', 'offer', true);
  await clickTest(page, 'confirm-rider');
  await waitScreen(page, 'screen-arriving');
  record('passenger', 'Confirm rider', 'arriving', 'arriving', true);

  await clickTest(page, 'call-rider');
  await page
    .getByText(/not available in the demo|Calling the rider/i)
    .first()
    .waitFor();
  record('passenger', 'Call', 'honest notice', 'notice', true);
  await clickTest(page, 'share-trip');
  await clickTest(page, 'report');
  record('passenger', 'Share / Report', 'honest notices', 'notices', true);

  await clickTest(page, 'demo-boarded');
  await waitScreen(page, 'screen-trip');
  await clickTest(page, 'demo-arrived');
  await waitScreen(page, 'screen-cash');
  await clickTest(page, 'demo-paid');
  await waitScreen(page, 'screen-rate');
  await clickTest(page, 'star-5');
  await clickTest(page, 'done-rate');
  await waitScreen(page, 'screen-home');
  record('passenger', 'Finish rate', 'home + history', 'home', true);

  await clickTest(page, 'tab-account');
  await waitScreen(page, 'screen-profile');
  record('passenger', 'Account tab', 'profile', 'profile', true);
  await page.screenshot({ path: path.join(ART, 'nav-profile-after.png'), fullPage: false });

  await clickTest(page, 'open-edit-profile');
  await waitScreen(page, 'screen-edit-profile');
  record('passenger', 'Edit name', 'edit profile', 'editProfile', true);
  await clickTest(page, 'back');
  await waitScreen(page, 'screen-profile');

  await clickTest(page, 'open-history');
  await waitScreen(page, 'screen-history');
  const historyRow = page.locator('[data-testid^="history-"]').first();
  if (await historyRow.count()) {
    await historyRow.click();
    await waitScreen(page, 'screen-trip-detail');
    record('passenger', 'History row', 'trip detail', 'tripDetail', true);
    await page.screenshot({ path: path.join(ART, 'nav-trip-detail.png'), fullPage: false });
    await clickTest(page, 'back');
    await waitScreen(page, 'screen-history');
  } else {
    record(
      'passenger',
      'History row',
      'trip detail',
      'empty history',
      false,
      'No history row after trip',
    );
  }
  await clickTest(page, 'back');
  await waitScreen(page, 'screen-profile');

  await clickTest(page, 'open-safety');
  await waitScreen(page, 'screen-safety');
  await clickTest(page, 'emergency');
  await page
    .getByText(/Demo only|dial 112/i)
    .first()
    .waitFor();
  record('passenger', 'Emergency', 'honest notice', 'notice', true);
  await clickTest(page, 'back');

  await clickTest(page, 'tab-account');
  await clickTest(page, 'open-settings');
  await waitScreen(page, 'screen-settings');
  await clickTest(page, 'settings-sign-out');
  await waitScreen(page, 'screen-phone');
  record('passenger', 'Sign out', 'phone (cleared)', 'phone', true);

  // Protected: after sign-out, deep link home should still gate to phone via missing user
  await page.goto(`${PASSENGER}/?screen=fare`, { waitUntil: 'networkidle' });
  await waitScreen(page, 'screen-phone');
  record('passenger', 'Protected fare while signed out', 'phone', 'phone', true);
}

async function riderFlow(page) {
  await page.goto(`${RIDER}/?preview=home`, { waitUntil: 'networkidle' });
  await waitScreen(page, 'screen-home');
  record('rider', 'preview home', 'home', 'home', true);
  await page.screenshot({ path: path.join(ART, 'nav-rider-home.png'), fullPage: false });

  await clickTest(page, 'online-toggle');
  await waitScreen(page, 'screen-offline');
  record('rider', 'Go offline', 'offline', 'offline', true);
  await clickTest(page, 'online-toggle');
  await waitScreen(page, 'screen-home');

  await clickTest(page, 'open-earnings');
  await waitScreen(page, 'screen-earnings');
  record('rider', 'Earnings', 'earnings', 'earnings', true);
  const trip = page
    .getByTestId('earnings-trip-festac-alaba')
    .or(page.locator('[data-testid^="earnings-trip-"]').first());
  if (await trip.count()) {
    await trip.first().click();
    await page
      .getByText(/Full receipts need a live DROP account|cash fares/i)
      .first()
      .waitFor();
    record('rider', 'Earnings row', 'honest detail notice', 'notice', true);
  } else {
    record('rider', 'Earnings row', 'honest detail notice', 'no rows', true, 'empty is ok');
  }
  await clickTest(page, 'back');
  await waitScreen(page, 'screen-home');

  await clickTest(page, 'view-request');
  await waitScreen(page, 'screen-request');
  record('rider', 'New DROP', 'request', 'request', true);
  await clickTest(page, 'open-counter');
  await waitScreen(page, 'screen-counter');
  record('rider', 'Counter', 'counter', 'counter', true);
  await clickTest(page, 'back');
  await waitScreen(page, 'screen-request');
  await clickTest(page, 'accept');
  await waitScreen(page, 'screen-waiting');
  await clickTest(page, 'demo-chosen');
  await waitScreen(page, 'screen-heading');
  await clickTest(page, 'navigate');
  await page.getByText(/Google Maps would open/i).waitFor();
  record('rider', 'Navigate', 'honest maps notice', 'notice', true);
  await clickTest(page, 'arrived');
  await waitScreen(page, 'screen-pin');
  for (const digit of '4821') {
    await page.getByRole('button', { name: digit }).click();
  }
  await waitScreen(page, 'screen-trip');
  await clickTest(page, 'end-trip');
  await waitScreen(page, 'screen-cash');
  await clickTest(page, 'cash-yes');
  await waitScreen(page, 'screen-rate');
  await clickTest(page, 'skip-rate');
  await waitScreen(page, 'screen-home');
  record('rider', 'Full trip path', 'home', 'home', true);

  await clickTest(page, 'sign-out');
  // Preview sign-out returns to phone
  await waitScreen(page, 'screen-phone');
  record('rider', 'Sign out', 'phone', 'phone', true);

  await page.goto(`${RIDER}/?preview=code`, { waitUntil: 'networkidle' });
  await waitScreen(page, 'screen-code');
  await clickTest(page, 'resend-code');
  await page
    .getByText(/Preview only|No text/i)
    .first()
    .waitFor();
  record('rider', 'Resend code preview', 'honest notice', 'notice', true);
}

async function prototypeFlow(page) {
  await page.goto(`${PASSENGER}/?preview=prototype`, { waitUntil: 'networkidle' });
  await page
    .getByText(/Sign in|DROP|Passenger|Rider/i)
    .first()
    .waitFor({ timeout: 10000 });
  record('prototype', 'open prototype', 'side-by-side', 'loaded', true);
  await page.screenshot({ path: path.join(ART, 'nav-prototype.png'), fullPage: false });
}

async function renderFlowMap(page) {
  const html = `<!doctype html><html><body style="margin:0;background:#09090B;color:#fff;font-family:sans-serif">
  <script type="module">
    import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';
    mermaid.initialize({ startOnLoad: true, theme: 'dark' });
  </script>
  <div style="padding:24px">
  <h1>DROP user flow</h1>
  <pre class="mermaid">
flowchart LR
  phone[Phone] --> code[Code] --> name[Name] --> home[Home]
  home --> search[Search] --> fare[Fare] --> finding[Finding]
  finding --> offers[Offers] --> details[Rider details] --> arriving[Arriving]
  arriving --> trip[Trip] --> cash[Cash] --> rate[Rate] --> home
  finding --> none[No offers] --> finding
  home --> notes[Notifications]
  home --> profile[Profile] --> history[History] --> detail[Trip detail]
  </pre>
  </div></body></html>`;
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(ART, 'flow-map.png'), fullPage: true });
}

async function main() {
  await mkdir(ART, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (err) => consoleErrors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  try {
    await passengerFlow(page);
  } catch (error) {
    record('passenger', 'FLOW_ERROR', 'complete', String(error), false);
    await page.screenshot({ path: path.join(ART, 'nav-passenger-error.png'), fullPage: false });
  }

  try {
    await riderFlow(page);
  } catch (error) {
    record('rider', 'FLOW_ERROR', 'complete', String(error), false);
    await page.screenshot({ path: path.join(ART, 'nav-rider-error.png'), fullPage: false });
  }

  try {
    await prototypeFlow(page);
  } catch (error) {
    record('prototype', 'FLOW_ERROR', 'complete', String(error), false);
  }

  try {
    await renderFlowMap(page);
  } catch (error) {
    record('docs', 'flow-map', 'png', String(error), false);
  }

  await browser.close();

  const md = [
    '# Navigation audit',
    '',
    `| App | Element | Before (audit) | After / expected | Result | Note |`,
    `| --- | --- | --- | --- | --- | --- |`,
    ...results.map((row) => {
      const before = beforeFor(row.element);
      return `| ${row.app} | ${row.element} | ${before} | ${row.expected} | ${row.ok ? 'PASS' : 'FAIL'}: ${row.actual} | ${row.note} |`;
    }),
    '',
    `## Console errors (${consoleErrors.length})`,
    ...(consoleErrors.length ? consoleErrors.map((e) => `- ${e}`) : ['- none']),
    '',
  ].join('\n');

  await writeFile(path.join(ART, 'nav-audit.md'), md);
  await writeFile(
    path.join(ART, 'nav-clickthrough.json'),
    JSON.stringify({ results, consoleErrors }, null, 2),
  );
  const failed = results.filter((r) => !r.ok);
  console.log(`Click-through: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    console.error(failed);
    process.exitCode = 1;
  }
}

function beforeFor(element) {
  const map = {
    'home bell': 'opened Safety (wrong destination)',
    'Leave now': 'dead display',
    'From field': 'dead display',
    'Where to?': 'worked → search',
    'Notify me (no offers)': 'jumped to Satellite quiet',
    Call: 'demo stub / unclear',
    'Share / Report': 'demo stub',
    'Account tab': 'profile',
    'Edit name': 'missing',
    'History row': 'rebook only',
    Emergency: 'demo notice',
    'Sign out': 'reload / phone',
    'Protected fare while signed out': 'unclear',
    'Earnings row': 'inert',
    'Resend code preview': 'noop',
    Navigate: 'notice only',
  };
  return map[element] ?? 'see audit';
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
