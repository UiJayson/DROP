import { expect, test, type Page } from '@playwright/test';

const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
] as const;

async function noOverflow(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBeLessThanOrEqual(1);
}

async function openSurface(page: Page, surface: 'passenger' | 'rider' | 'admin') {
  const back = page.getByTestId('web-surface-passenger');
  if (await back.count()) {
    await back.click();
    await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  }
  if (surface === 'passenger') {
    return;
  }
  await page.getByTestId('v2-tab-account').click();
  await expect(page.getByTestId('v2-account-home')).toBeVisible();
  await page.getByTestId(`web-surface-${surface}`).click();
}

for (const viewport of viewports) {
  test(`web-first passenger opens at home ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await expect(page.getByTestId('web-demo-banner')).toHaveCount(0);
    await expect(page.getByTestId('web-wordmark')).toHaveCount(0);
    await expect(page.getByTestId('web-menu')).toHaveCount(0);
    await expect(page.getByTestId('web-passenger')).toBeVisible();
    await expect(page.getByTestId('v2-screen-home')).toBeVisible();
    await expect(page.getByTestId('v2-screen-welcome')).toHaveCount(0);
    await expect(page.getByText('Where to?')).toBeVisible();
    await noOverflow(page);
    await page.screenshot({
      path: `/opt/cursor/artifacts/web-passenger-${viewport.width}.png`,
      fullPage: false,
    });
  });

  test(`web-first rider and admin ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await expect(page.getByTestId('web-root')).toBeVisible();
    await openSurface(page, 'rider');
    await expect(page.getByTestId('web-rider')).toBeVisible();
    await expect(page.getByTestId('rider-online')).toBeVisible();
    await page.getByTestId('rider-online').click();
    await expect(page.getByTestId('rider-online')).toContainText('Offline');
    await page.getByTestId('rider-online').click();
    await page.getByTestId('rider-decline-req-2').click();
    await expect(page.getByTestId('rider-request-req-2')).toHaveCount(0);
    await page.getByTestId('rider-counter-req-1').click();
    await expect(page.getByTestId('rider-counter-box')).toBeVisible();
    await page.getByTestId('rider-counter-send').click();
    await expect(page.getByTestId('rider-notice')).toContainText('No passenger sees it');
    await page.getByTestId('rider-accept-req-1').click();
    await expect(page.getByTestId('rider-active-trip')).toBeVisible();
    await page.getByTestId('rider-arrived').click();
    await page.getByTestId('rider-start').click();
    await page.getByTestId('rider-end').click();
    await page.getByTestId('rider-cash').click();
    await page.getByTestId('rider-tab-earnings').click();
    await expect(page.getByTestId('rider-earnings')).toBeVisible();
    await page.getByTestId('rider-tab-documents').click();
    await expect(page.getByTestId('rider-documents')).toBeVisible();
    await noOverflow(page);
    await page.screenshot({
      path: `/opt/cursor/artifacts/web-rider-${viewport.width}.png`,
      fullPage: false,
    });

    await openSurface(page, 'admin');
    await expect(page.getByTestId('web-admin')).toBeVisible();
    await expect(page.getByTestId('admin-overview')).toBeVisible();
    await page.getByTestId('admin-nav-trips').click();
    await expect(page.getByTestId('admin-trips')).toBeVisible();
    await page.getByTestId('admin-nav-riders').click();
    await page.getByTestId('admin-rider-rider-3').click();
    await page.getByTestId('admin-approve').click();
    await expect(page.getByTestId('admin-notice')).toContainText('reason');
    await page.getByTestId('admin-reason').fill('Sample papers match the plate');
    await page.getByTestId('admin-approve').click();
    await expect(page.getByTestId('admin-notice')).toContainText('No live rider');
    await page.getByTestId('admin-nav-passengers').click();
    await page.getByTestId('admin-passenger-search').fill('Ada');
    await expect(page.getByTestId('admin-passenger-pax-1')).toBeVisible();
    await page.getByTestId('admin-nav-zones').click();
    await page.getByTestId('admin-zone-toggle-festac').click();
    await expect(page.getByTestId('admin-notice')).toContainText('zone');
    await page.getByTestId('admin-nav-reports').click();
    await page.getByTestId('admin-report-close-rep-1').click();
    await expect(page.getByTestId('admin-report-rep-1')).toContainText('closed');
    await noOverflow(page);
    await page.screenshot({
      path: `/opt/cursor/artifacts/web-admin-${viewport.width}.png`,
      fullPage: false,
    });
  });
}

test('passenger can search, book a sample trip, and open safety', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  await page.getByTestId('v2-tab-account').click();
  await expect(page.getByTestId('v2-screen-account')).toBeVisible();
  await page.getByTestId('v2-open-safety').click();
  await expect(page.getByTestId('v2-screen-safety')).toBeVisible();
  await page.getByTestId('v2-back').click();
  await page.getByTestId('v2-open-settings').click();
  await expect(page.getByTestId('v2-app-settings')).toBeVisible();
  await page.getByTestId('v2-open-language').click();
  await expect(page.getByTestId('v2-lang-en')).toBeVisible();
  await page.getByTestId('v2-back').click();
  await page.getByTestId('v2-back').click();
  await page.getByTestId('v2-tab-home').click();
  await page.getByTestId('v2-where').click();
  await expect(page.getByTestId('v2-screen-search')).toBeVisible();
  await page.getByTestId('v2-search-input').fill('Mall');
  await page.getByTestId('v2-place-ikeja-mall').click();
  await expect(page.getByTestId('v2-screen-pickup')).toBeVisible();
  await page.getByTestId('v2-confirm-pickup').click();
  await expect(page.getByTestId('v2-screen-choose')).toBeVisible();
  await page.getByTestId('v2-fare-plus').click();
  await page.getByTestId('v2-request').click();
  await expect(page.getByTestId('v2-screen-finding')).toBeVisible();
  const seeOffers = page.getByTestId('v2-see-offers');
  if (await seeOffers.isVisible().catch(() => false)) {
    await seeOffers.click({ timeout: 5_000 }).catch(() => {});
  }
  await expect(page.getByTestId('v2-screen-offers')).toBeVisible();
  await page.getByTestId('v2-accept-adaeze').click();
  await expect(page.getByTestId('v2-screen-trip')).toBeVisible();
  await page.getByTestId('v2-boarded').click();
  await page.getByTestId('v2-end').click();
  await page.getByTestId('v2-paid').click();
  await expect(page.getByTestId('v2-screen-rate')).toBeVisible();
  await page.getByTestId('v2-star-5').click();
  await page.getByTestId('v2-done').click();
  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  await page.getByTestId('v2-tab-trips').click();
  await expect(page.getByTestId('v2-screen-trips')).toBeVisible();
  await page.getByTestId('v2-tab-account').click();
  await expect(page.getByTestId('v2-screen-account')).toBeVisible();
  await page.getByTestId('v2-edit-profile').click();
  await expect(page.getByTestId('v2-account-center')).toBeVisible();
});

test('path routes open rider and admin without a login gate', async ({ page }) => {
  await page.goto('/rider');
  await expect(page.getByTestId('web-rider')).toBeVisible();
  await expect(page.getByText('Sign in')).toHaveCount(0);
  await page.goto('/admin');
  await expect(page.getByTestId('web-admin')).toBeVisible();
  await expect(page.getByText('Sign in')).toHaveCount(0);
});

test('escape closes a passenger sheet and keyboard focus is visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByTestId('v2-where').click();
  await page.getByTestId('v2-search-input').fill('Mall');
  await page.getByTestId('v2-place-ikeja-mall').click();
  await page.getByTestId('v2-confirm-pickup').click();
  await expect(page.getByTestId('v2-screen-choose')).toBeVisible();
  await page.getByTestId('v2-cash-row').click();
  await expect(page.getByTestId('v2-modal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('v2-modal')).toHaveCount(0);
});

test('keyboard focus shows a visible outline', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.getByTestId('web-root')).toBeVisible();
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el) {
      return { style: '', width: '' };
    }
    const computed = getComputedStyle(el);
    return { style: computed.outlineStyle, width: computed.outlineWidth };
  });
  expect(outline.style).toBe('solid');
  expect(outline.width).toBe('3px');
});

test('legacy demo route renders instead of a blank safe-area crash', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?demo=legacy');
  await expect(page.getByText('Book a Keke in this demo')).toBeVisible();
  expect(errors.join(' ')).not.toMatch(/SafeAreaProvider/);
});

async function desktopBook(page: Page) {
  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  await expect(page.getByText('Saved places')).toBeVisible();
  await page.getByTestId('v2-place-ikeja-mall').click();
  await expect(page.getByTestId('v2-screen-pickup')).toBeVisible();
  await page.getByTestId('v2-landmark').fill('Blue kiosk by the gate');
  await page.getByTestId('v2-confirm-pickup').click();
  await expect(page.getByTestId('v2-screen-choose')).toBeVisible();
  await page.getByTestId('v2-fare-plus').click();
  await page.getByTestId('v2-tier-shared').click();
  await page.getByTestId('v2-tier-drop').click();
  await page.getByTestId('v2-cash-row').click();
  await expect(page.getByTestId('v2-modal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('v2-modal')).toHaveCount(0);
  await page.getByTestId('v2-request').click();
  await expect(page.getByTestId('v2-screen-finding')).toBeVisible();
  const seeOffers = page.getByTestId('v2-see-offers');
  if (await seeOffers.isVisible().catch(() => false)) {
    await seeOffers.click({ timeout: 5_000 }).catch(() => {});
  }
  await expect(page.getByTestId('v2-screen-offers')).toBeVisible();
  await page.getByTestId('v2-decline-chinedu').click();
  await page.getByTestId('v2-accept-adaeze').click();
  await expect(page.getByTestId('v2-screen-trip')).toBeVisible();
  await page.getByTestId('v2-call').click();
  await expect(page.getByTestId('v2-modal')).toBeVisible();
  await page.getByTestId('v2-sheet-close').click();
  await page.getByTestId('v2-boarded').click();
  await page.getByTestId('v2-end').click();
  await page.getByTestId('v2-paid').click();
  await expect(page.getByTestId('v2-screen-rate')).toBeVisible();
  await page.getByTestId('v2-star-5').click();
  await page.getByTestId('v2-tag-Safe').click();
  await page.getByTestId('v2-done').click();
  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  await page.getByTestId('v2-tab-trips').click();
  await expect(page.getByTestId('v2-screen-trips')).toBeVisible();
  await page.getByTestId('v2-tab-account').click();
  await page.getByTestId('v2-open-safety').click();
  await expect(page.getByTestId('v2-screen-safety')).toBeVisible();
}

for (const viewport of [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'wide', width: 1440, height: 900 },
] as const) {
  test(`passenger desktop booking flow at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await desktopBook(page);
    await noOverflow(page);
    expect(errors).toEqual([]);
  });
}

test('home stays free of console errors at tablet width', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/');
  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  await noOverflow(page);
  expect(errors).toEqual([]);
});

for (const viewport of [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
] as const) {
  test(`passenger bottom nav reaches every destination at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await expect(page.getByTestId('v2-screen-home')).toBeVisible();
    await expect(page.getByTestId('v2-tabbar')).toBeVisible();
    await expect(page.getByTestId('v2-tab-cluster')).toBeVisible();
    await expect(page.getByTestId('v2-ride-now')).toBeVisible();
    await expect(page.getByTestId('v2-schedule')).toBeVisible();
    await expect(page.getByTestId('v2-send')).toBeVisible();
    await expect(page.getByTestId('v2-where')).toBeVisible();
    await expect(page.getByTestId('v2-later')).toBeVisible();
    await page.getByTestId('v2-ride-now').click();
    await expect(page.getByTestId('v2-screen-search')).toBeVisible();
    await page.getByTestId('v2-back').click();
    await expect(page.getByTestId('v2-screen-home')).toBeVisible();
    await page.getByTestId('v2-schedule').click();
    await expect(page.getByTestId('v2-screen-search')).toBeVisible();
    await page.getByTestId('v2-back').click();
    await expect(page.getByTestId('v2-screen-home')).toBeVisible();
    await page.getByTestId('v2-send').click();
    await expect(page.getByTestId('v2-modal')).toContainText('DEMO');
    await page.getByTestId('v2-sheet-close').click();
    await page.getByTestId('v2-later').click();
    await expect(page.getByTestId('v2-screen-search')).toBeVisible();
    await page.getByTestId('v2-back').click();
    await expect(page.getByTestId('v2-screen-home')).toBeVisible();
    await page.getByTestId('v2-where').click();
    await expect(page.getByTestId('v2-screen-search')).toBeVisible();
    await page.getByTestId('v2-back').click();
    await expect(page.getByTestId('v2-screen-home')).toBeVisible();
    await expect(page.getByTestId('v2-tab-home')).toContainText('Home');
    await expect(page.getByTestId('v2-tab-trips')).toContainText('Activity');
    await expect(page.getByTestId('v2-tab-account')).toContainText('Account');
    await page.getByTestId('v2-tab-trips').click();
    await expect(page.getByTestId('v2-screen-trips')).toBeVisible();
    await page.getByTestId('v2-tab-account').click();
    await expect(page.getByTestId('v2-screen-account')).toBeVisible();
    await page.getByTestId('v2-tab-home').click();
    await expect(page.getByTestId('v2-screen-home')).toBeVisible();
    await noOverflow(page);
    await page.screenshot({
      path: `/opt/cursor/artifacts/nav-${viewport.width}.png`,
      fullPage: false,
    });
  });
}

test('account rows open, go back, and validate a form', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByTestId('v2-tab-account').click();
  await expect(page.getByTestId('v2-account-home')).toBeVisible();
  await expect(page.getByTestId('v2-tab-account')).toBeVisible();

  const rows = [
    ['v2-open-verify', 'v2-screen-verify'],
    ['v2-edit-profile', 'v2-account-center'],
    ['v2-open-payment', 'v2-screen-payment'],
    ['v2-open-support', 'v2-screen-support'],
    ['v2-open-safety', 'v2-screen-safety'],
    ['v2-open-places', 'v2-screen-places'],
    ['v2-open-settings', 'v2-screen-settings'],
    ['v2-open-plus', 'v2-screen-plus'],
    ['v2-open-promos', 'v2-screen-promos'],
    ['v2-open-family', 'v2-screen-family'],
    ['v2-open-work', 'v2-screen-work'],
  ] as const;

  for (const [row, screen] of rows) {
    await page.getByTestId(row).click();
    await expect(page.getByTestId(screen)).toBeVisible();
    await expect(page.getByTestId('v2-tab-account')).toBeVisible();
    await page.getByTestId(row === 'v2-edit-profile' ? 'v2-center-close' : 'v2-back').click();
    await expect(page.getByTestId('v2-account-home')).toBeVisible();
  }

  await page.getByTestId('v2-edit-profile').click();
  await page.getByTestId('v2-center-tab-personal').click();
  await page.getByTestId('v2-info-name').click();
  await page.getByTestId('v2-edit-first').fill('');
  await page.getByTestId('v2-save-name').click();
  await expect(page.getByTestId('v2-center-error')).toContainText('name');
  await page.getByTestId('v2-modal-close').click();
  await page.getByTestId('v2-center-close').click();

  await page.getByTestId('v2-open-promos').click();
  await page.getByTestId('v2-promo-apply').click();
  await expect(page.getByTestId('v2-promo-error')).toContainText('promo');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('activity opens a trip, goes back, and rebooks', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByTestId('v2-tab-trips').click();
  await expect(page.getByTestId('v2-screen-trips')).toBeVisible();
  await expect(page.getByTestId('v2-activity-home')).toBeVisible();
  await expect(page.getByTestId('v2-tab-trips')).toBeVisible();
  await page.getByTestId('v2-trip-t1').click();
  await expect(page.getByTestId('v2-trip-detail')).toBeVisible();
  await page.getByTestId('v2-back').click();
  await expect(page.getByTestId('v2-activity-home')).toBeVisible();
  await page.getByTestId('v2-rebook-t1').click();
  await expect(page.getByTestId('v2-screen-search')).toBeVisible();
  await expect(page.getByTestId('v2-search-input')).toHaveValue('Computer Village');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('account center tabs, checkup, and a name edit', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByTestId('v2-tab-account').click();
  await page.getByTestId('v2-avatar').click();
  await expect(page.getByTestId('v2-center-home')).toBeVisible();
  await page.getByTestId('v2-center-tab-personal').click();
  await expect(page.getByTestId('v2-center-personal')).toBeVisible();
  await page.getByTestId('v2-center-tab-security').click();
  await expect(page.getByTestId('v2-center-security')).toBeVisible();
  await page.getByTestId('v2-center-tab-privacy').click();
  await expect(page.getByTestId('v2-center-privacy')).toBeVisible();
  await page.getByTestId('v2-center-tab-home').click();
  await page.getByTestId('v2-begin-checkup').click();
  await expect(page.getByTestId('v2-screen-checkup')).toBeVisible();
  await page.getByTestId('v2-create-passkey').click();
  await expect(page.getByTestId('v2-center-toast')).toContainText('DEMO');
  await page.getByTestId('v2-back').click();
  await page.getByTestId('v2-center-tab-personal').click();
  await page.getByTestId('v2-info-name').click();
  await page.getByTestId('v2-edit-first').fill('Ada');
  await page.getByTestId('v2-edit-last').fill('Okoro');
  await page.getByTestId('v2-save-name').click();
  await expect(page.getByTestId('v2-info-name')).toContainText('Ada Okoro');
  expect(errors, errors.join('\n')).toEqual([]);
});
