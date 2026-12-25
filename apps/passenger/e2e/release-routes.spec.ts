import { expect, test } from '@playwright/test';

test('labelled demo stays isolated from live sign-in', async ({ page }) => {
  await page.goto('/?prototype=v2');
  await expect(page.getByTestId('v2-screen-welcome')).toBeVisible();
  await expect(page.getByText('Lagos, one tap away')).toBeVisible();
  await page.getByTestId('v2-continue').click();
  await expect(page.getByTestId('v2-screen-phone')).toBeVisible();
  await page.getByTestId('v2-send-code').click();
  await expect(page.getByTestId('v2-notice')).toContainText('No text is sent');
});

test('a GitHub Pages build without keys opens the labelled demo, not a live account', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('web-demo-banner')).toHaveCount(0);
  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
  await expect(page.getByText('Live DROP needs Supabase keys')).toHaveCount(0);
});

test('legacy live v1 remains reachable for rollback', async ({ page }) => {
  await page.goto('/?legacy=1');
  await expect(page.getByRole('heading', { name: 'Where to?' })).toBeVisible();
  await expect(page.getByText('Book a Keke in this demo')).toBeVisible();
});

test('an invalid share token does not open a live trip', async ({ page }) => {
  await page.goto('/?share=not-a-token');
  await expect(page.getByTestId('v2-screen-home')).toBeVisible();
});

test('demo OTP rejects a wrong code and does not open a live account', async ({ page }) => {
  await page.goto('/?prototype=v2');
  await page.getByTestId('v2-continue').click();
  await page.getByTestId('v2-phone').fill('08030002194');
  await page.getByTestId('v2-send-code').click();
  await expect(page.getByTestId('v2-screen-otp')).toBeVisible();
  await page.getByTestId('v2-otp').fill('000000');
  await expect(page.getByTestId('v2-notice')).toContainText('482913');
  await expect(page.getByTestId('v2-screen-home')).toHaveCount(0);
});

const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
] as const;

for (const viewport of viewports) {
  test(`labelled demo renders at ${viewport.name} ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/?prototype=v2');
    await expect(page.getByTestId('v2-screen-welcome')).toBeVisible();
    await expect(page.getByText('Lagos, one tap away')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
}
