import { expect, test, type Page } from '@playwright/test';

const viewports = [
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
] as const;

async function waitMap(page: Page) {
  const idle = page.getByTestId('v2-map-idle');
  if (await idle.count()) {
    await expect(idle).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(700);
  }
}

async function shot(page: Page, name: string, enabled: boolean) {
  if (!enabled) {
    return;
  }
  await page.screenshot({
    path: `/opt/cursor/artifacts/proto-${name}.png`,
    fullPage: false,
  });
}

async function noOverflow(page: Page) {
  const extra = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(extra).toBeLessThanOrEqual(1);
}

async function dismissNotice(page: Page) {
  const notice = page.getByTestId('v2-notice');
  if (await notice.isVisible().catch(() => false)) {
    await notice.getByRole('button', { name: 'Dismiss' }).click();
  }
}

async function book(page: Page, shots: boolean) {
  await page.goto('/?prototype=v2');
  await expect(page.getByTestId('v2-screen-welcome')).toBeVisible();
  await expect(page.getByText('Lagos, one tap away')).toBeVisible();
  await shot(page, 'welcome', shots);
  await noOverflow(page);

  await page.getByTestId('v2-continue').click();
  await expect(page.getByTestId('v2-screen-phone')).toBeVisible();
  await page.getByTestId('v2-send-code').click();
  await expect(page.getByTestId('v2-notice')).toContainText('No text is sent');
  await dismissNotice(page);
  await page.getByTestId('v2-phone').fill('08030002194');
  await shot(page, 'phone', shots);
  await page.getByTestId('v2-send-code').click();

  await expect(page.getByTestId('v2-screen-otp')).toBeVisible();
  await expect(page.getByText('482913')).toBeVisible();
  await page.getByTestId('v2-resend').click();
  await expect(page.getByTestId('v2-notice')).toContainText('No text is sent');
  await dismissNotice(page);
  await page.getByTestId('v2-otp').fill('000000');
  await page.getByTestId('v2-verify').click();
  await expect(page.getByTestId('v2-notice')).toContainText('482913');
  await dismissNotice(page);
  await page.getByTestId('v2-otp').fill('482913');
  await shot(page, 'otp', shots);
  await page.getByTestId('v2-verify').click();

  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  await expect(page.getByTestId('v2-map-ready')).toBeVisible();
  await waitMap(page);
  await page.getByTestId('v2-locate').click();
  await expect(page.getByText('did not share a Lagos location')).toHaveCount(0);
  await waitMap(page);
  // Capture the fitted home strip (kekes above the sheet) before pan/zoom probes.
  await shot(page, 'home', shots);
  await noOverflow(page);
  await page.getByTestId('v2-zoom-in').click();
  await page.getByTestId('v2-zoom-out').click();
  const map = page.getByTestId('v2-map-ready');
  const box = await map.boundingBox();
  if (box) {
    const x = box.x + box.width * 0.5;
    const y = box.y + Math.min(120, box.height * 0.22);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 70, y + 40, { steps: 6 });
    await page.mouse.up();
  }
  await waitMap(page);

  // Schedule is destination-first so its map can show the route and both
  // markers like the ZEOVA frame: pick the place, then set the time.
  await page.getByTestId('v2-schedule').click();
  await expect(page.getByTestId('v2-screen-search')).toBeVisible();
  await page.getByTestId('v2-search-input').fill('Shoprite');
  await page.getByTestId('v2-place-shoprite').click();
  await expect(page.getByTestId('v2-screen-schedule')).toBeVisible();
  await waitMap(page);
  // The route fetch + camera fit land after the map's first idle; give the
  // schedule map a beat so its screenshot shows the route, not bare tiles.
  await expect(page.getByRole('img', { name: 'Destination Shoprite Festac' })).toBeVisible();
  await page.waitForTimeout(2_000);
  await page.getByTestId('v2-when-dropoff').click();
  await page.getByTestId('v2-when-pickup').click();
  await page.getByTestId('v2-hour-10').click({ force: true });
  await page.getByTestId('v2-minute-45').click({ force: true });
  await shot(page, 'schedule', shots);
  await page.getByTestId('v2-schedule-next').click();
  await expect(page.getByTestId('v2-screen-pickup')).toBeVisible();
  await page.getByTestId('v2-back').click();
  await expect(page.getByTestId('v2-screen-schedule')).toBeVisible();
  await page.getByTestId('v2-back').click();
  await expect(page.getByTestId('v2-screen-search')).toBeVisible();
  await page.getByTestId('v2-back').click();
  await expect(page.getByTestId('v2-screen-home')).toBeVisible();

  await page.getByTestId('v2-services').click();
  await expect(page.getByTestId('v2-modal')).toBeVisible();
  await page.getByTestId('v2-sheet-close').click();
  await page.getByTestId('v2-cash').click();
  await expect(page.getByText('does not charge a card')).toBeVisible();
  await page.getByTestId('v2-sheet-close').click();
  await expect(page.getByTestId('v2-modal')).toHaveCount(0);

  await page.getByTestId('v2-where').click();
  await expect(page.getByTestId('v2-screen-search')).toBeVisible();
  await page.getByTestId('v2-search-input').fill('bridge');
  await page.getByTestId('v2-place-bridge').click();
  await expect(page.getByTestId('v2-notice')).toContainText('does not run');
  await dismissNotice(page);
  // Shoprite keeps the map at street-readable zoom (Alaba is ~8 km and washes out).
  await page.getByTestId('v2-search-input').fill('Shoprite');
  await shot(page, 'search', shots);
  await page.getByTestId('v2-place-shoprite').click();

  await expect(page.getByTestId('v2-screen-pickup')).toBeVisible();
  await expect(page.getByText('Pickup here')).toBeVisible();
  await waitMap(page);
  const before = await page.getByTestId('v2-pickup-coord').innerText();
  const pickupMap = await page.getByTestId('v2-map-ready').boundingBox();
  if (pickupMap) {
    const x = pickupMap.x + pickupMap.width * 0.45;
    const y = pickupMap.y + 100;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 90, y + 30, { steps: 8 });
    await page.mouse.up();
  }
  await expect(page.getByTestId('v2-pickup-coord')).not.toHaveText(before, { timeout: 8_000 });
  await page.getByTestId('v2-landmark').fill('Blue kiosk by the gate');
  await page.getByTestId('v2-search-again').click();
  await expect(page.getByTestId('v2-screen-search')).toBeVisible();
  await page.getByTestId('v2-back').click();
  await expect(page.getByTestId('v2-screen-pickup')).toBeVisible();
  await waitMap(page);
  await shot(page, 'pickup', shots);
  await page.getByTestId('v2-confirm-pickup').click();

  await expect(page.getByTestId('v2-screen-choose')).toBeVisible();
  await expect(page.getByTestId('v2-route-kind')).toHaveText('Route follows the roads', {
    timeout: 25_000,
  });
  await waitMap(page);
  const fare = await page.getByTestId('v2-fare').innerText();
  await page.getByTestId('v2-fare-plus').click();
  await expect(page.getByTestId('v2-fare')).not.toHaveText(fare);
  await page.getByTestId('v2-fare-minus').click();
  await page.getByTestId('v2-tier-shared').click();
  await page.getByTestId('v2-tier-drop').click();
  await page.getByTestId('v2-cash-row').click();
  await expect(page.getByTestId('v2-modal')).toBeVisible();
  await page.getByTestId('v2-sheet-close').click();
  await waitMap(page);
  await shot(page, 'choose', shots);
  await noOverflow(page);
  await page.getByTestId('v2-request').click();

  await expect(page.getByTestId('v2-screen-finding')).toBeVisible();
  await waitMap(page);
  await shot(page, 'finding', shots);
  const seeOffers = page.getByTestId('v2-see-offers');
  if (await seeOffers.isVisible().catch(() => false)) {
    // Finding can auto-advance to offers; a detached button means it did.
    await seeOffers.click({ timeout: 5_000 }).catch(() => {});
  }
  await expect(page.getByTestId('v2-screen-offers')).toBeVisible();
  await page.getByTestId('v2-decline-ibrahim').click();
  await expect(page.getByTestId('v2-offer-ibrahim')).toHaveCount(0);
  await shot(page, 'offers', shots);
  await page.getByTestId('v2-accept-adaeze').click();

  await expect(page.getByTestId('v2-screen-trip')).toBeVisible();
  await expect(page.getByTestId('v2-pin')).toContainText('4 8 2 1');
  await page.getByTestId('v2-call').click();
  await expect(page.getByText('No call is placed')).toBeVisible();
  await page.getByTestId('v2-sheet-close').click();
  await page.getByTestId('v2-share').click();
  await expect(page.getByText('No link is sent')).toBeVisible();
  await page.getByTestId('v2-sheet-close').click();
  await shot(page, 'trip', shots);
  await page.getByTestId('v2-boarded').click();
  await page.getByTestId('v2-end').click();
  await expect(page.getByTestId('v2-paid')).toBeVisible();
  await shot(page, 'cash', shots);
  await page.getByTestId('v2-paid').click();

  await expect(page.getByTestId('v2-screen-rate')).toBeVisible();
  await page.getByTestId('v2-done').click();
  await expect(page.getByTestId('v2-notice')).toContainText('Choose a star');
  await dismissNotice(page);
  await page.getByTestId('v2-star-5').click();
  await page.getByTestId('v2-tag-Safe').click();
  await page.getByTestId('v2-tag-Polite').click();
  await shot(page, 'rate', shots);
  await page.getByTestId('v2-done').click();

  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  await page.getByTestId('v2-tab-trips').click();
  await expect(page.getByTestId('v2-screen-trips')).toBeVisible();
  await expect(page.getByText('Festac Town → Shoprite Festac')).toBeVisible();
  await shot(page, 'trips', shots);
  await page.getByTestId('v2-tab-account').click();
  await expect(page.getByTestId('v2-screen-account')).toBeVisible();
  await shot(page, 'account', shots);
  await page.getByTestId('v2-rider').click();
  await expect(page.getByTestId('v2-screen-rider')).toBeVisible();
  await page.getByTestId('v2-rider-online').click();
  await page.getByTestId('v2-seats-2').click();
  await page.getByTestId('v2-rider-accept').click();
  await expect(page.getByTestId('v2-notice')).toContainText('offline');
  await dismissNotice(page);
  await page.getByTestId('v2-rider-online').click();
  await page.getByTestId('v2-rider-accept').click();
  await expect(page.getByTestId('v2-notice')).toContainText('Sample only');
  await dismissNotice(page);
  await shot(page, 'rider', shots);
  await page.getByTestId('v2-back').click();
  await expect(page.getByTestId('v2-screen-account')).toBeVisible();
  await page.getByTestId('v2-sign-out').click();
  await expect(page.getByTestId('v2-screen-welcome')).toBeVisible();
  await noOverflow(page);
}

for (const viewport of viewports) {
  test(`prototype v2 booking at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await book(page, viewport.width === 390);
  });
}

test('the default route and the older preview stay on the current design', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByText('Lagos, one tap away')).toHaveCount(0);
  await expect(page.getByText('Where to?')).toBeVisible();
  await expect(page.getByText('Send code')).toBeVisible();

  await page.goto('/?preview=prototype');
  await expect(page.getByText('DROP demo')).toBeVisible();
  await expect(page.getByText('Lagos, one tap away')).toHaveCount(0);
});
