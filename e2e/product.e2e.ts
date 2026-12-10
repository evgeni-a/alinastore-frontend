import { expect, test } from '@playwright/test';
import { NBSP, setupApp } from './mockApi';

test.use({ viewport: { width: 393, height: 852 } });

test('direct link works after a reload and shows the first-screen essentials', async ({ page }) => {
	await setupApp(page);
	await page.goto('/product/p-milk');
	await page.reload();

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mleczko oczyszczające');
	await expect(page.getByText("Gerard's · AQUASENSE")).toBeVisible();
	await expect(page.getByTestId('pack-price')).toHaveText(`120,50${NBSP}zł`);
	await expect(page.getByTestId('price-per-100')).toContainText(`60,25${NBSP}zł`);
	await expect(page.getByRole('button', { name: 'Dodaj do koszyka' })).toBeVisible();

	// Only sections backed by data are rendered
	await expect(page.getByRole('heading', { name: 'Dla kogo' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Skład INCI' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Jak stosować' })).toHaveCount(0);
	// Original name stays available for matching with the packaging
	await expect(page.getByText('Cleansing milk for normal to dry skin')).toBeVisible();
});

test('pack size switch on the product page updates both prices', async ({ page }) => {
	await setupApp(page);
	await page.goto('/product/p-gel');
	await expect(page.getByTestId('pack-price')).toHaveText(`80,00${NBSP}zł`);
	await expect(page.getByText('Twoja cena')).toBeVisible();
	await page.getByText(`500${NBSP}ml`).click();
	await expect(page.getByTestId('pack-price')).toHaveText(`288,00${NBSP}zł`);
	await expect(page.getByTestId('price-per-100')).toContainText(`57,60${NBSP}zł`);
});

test('a product the customer has no access to shows a clear message', async ({ page }) => {
	await setupApp(page);
	await page.goto('/product/p-not-available');
	await expect(page.getByRole('heading', { name: 'Ten produkt jest niedostępny' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Powrót do katalogu' })).toBeVisible();
});
