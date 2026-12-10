import { expect, test } from '@playwright/test';
import { PRODUCTS, setupApp } from './mockApi';

test.describe('mobile header (360 px)', () => {
	test.use({ viewport: { width: 360, height: 780 } });

	test('fits in one row with a two-digit cart counter', async ({ page }) => {
		// 12 different positions in the cart
		await setupApp(page, { cart: PRODUCTS.slice(5, 17).map((p) => ({ skuId: p.skus[0].skuId, quantity: 1 })) });
		await page.goto('/catalog');
		await expect(page.getByTestId('cart-count')).toHaveText('12');

		const header = page.locator('header');
		const boxes = await Promise.all(
			[
				header.getByRole('link', { name: 'Alina Store' }),
				header.locator('button[aria-controls="language-menu"]'),
				header.getByRole('link', { name: /Koszyk/ }),
				header.locator('button[aria-controls="mobile-menu"]')
			].map((locator) => locator.boundingBox())
		);
		// Same row, left to right, nothing overlapping or outside the viewport
		for (let i = 1; i < boxes.length; i++) {
			expect(boxes[i]!.x).toBeGreaterThanOrEqual(boxes[i - 1]!.x + boxes[i - 1]!.width - 1);
			expect(Math.abs(boxes[i]!.y + boxes[i]!.height / 2 - (boxes[0]!.y + boxes[0]!.height / 2))).toBeLessThan(6);
		}
		const badge = (await page.getByTestId('cart-count').boundingBox())!;
		expect(badge.x + badge.width).toBeLessThanOrEqual(boxes[3]!.x + 1);
		expect(boxes[3]!.x + boxes[3]!.width).toBeLessThanOrEqual(360);
		expect((await header.boundingBox())!.height).toBeLessThanOrEqual(60);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
	});

	test('language menu: full names, keyboard, Escape returns focus, page is kept', async ({ page }) => {
		await setupApp(page);
		await page.goto('/catalog?type=toner');
		const trigger = page.locator('button[aria-controls="language-menu"]');
		await expect(trigger).toHaveText('PL');

		await trigger.focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('menuitemradio')).toHaveText(['Polski', 'English', 'Українська', 'Русский']);
		await expect(page.getByRole('menuitemradio', { name: 'Polski' })).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(page.getByRole('menu')).toHaveCount(0);
		await expect(trigger).toBeFocused();

		await page.keyboard.press('Enter');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Enter');
		await expect(trigger).toHaveText('UK');
		await expect(trigger).toBeFocused();
		// Same page, same filter, translated content
		await expect(page).toHaveURL(/\/catalog\?type=toner$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Каталог товарів');
		await expect(page.getByRole('heading', { name: 'Тонік без спирту' })).toBeVisible();
	});

	test('mobile menu holds catalog, orders, profile and logout and is keyboard friendly', async ({ page }) => {
		await setupApp(page);
		await page.goto('/catalog');
		const trigger = page.locator('button[aria-controls="mobile-menu"]');

		await trigger.focus();
		await page.keyboard.press('Enter');
		await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await expect(page.getByRole('menuitem')).toHaveText(['Katalog', 'Moje zamówienia', 'Profil', 'Wyloguj się']);
		await page.keyboard.press('End');
		await expect(page.getByRole('menuitem', { name: 'Wyloguj się' })).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(page.getByRole('menu')).toHaveCount(0);
		await expect(trigger).toBeFocused();

		// Click outside closes it as well
		await trigger.click();
		await page.mouse.click(100, 600);
		await expect(page.getByRole('menu')).toHaveCount(0);

		await trigger.click();
		await page.getByRole('menuitem', { name: 'Moje zamówienia' }).click();
		await expect(page).toHaveURL(/\/orders$/);

		await page.locator('header').getByRole('link', { name: /Koszyk/ }).click();
		await expect(page).toHaveURL(/\/cart$/);
	});

	test('logout from the mobile menu leads to the guest header', async ({ page }) => {
		await setupApp(page);
		await page.goto('/catalog');
		await page.locator('button[aria-controls="mobile-menu"]').click();
		await page.getByRole('menuitem', { name: 'Wyloguj się' }).click();
		await expect(page).toHaveURL(/\/login$/);
		await expect(page.locator('button[aria-controls="language-menu"]')).toBeVisible();
		await expect(page.locator('button[aria-controls="mobile-menu"]')).toHaveCount(0);
		await expect(page.locator('header').getByRole('link', { name: /Koszyk/ })).toHaveCount(0);
	});
});

test.describe('desktop header', () => {
	test.use({ viewport: { width: 1440, height: 900 } });

	test('catalog and orders are direct links, logout lives in the account menu', async ({ page }) => {
		await setupApp(page);
		await page.goto('/catalog');
		const header = page.locator('header');
		await expect(header.getByRole('link', { name: 'Katalog' })).toBeVisible();
		await expect(header.getByRole('link', { name: 'Moje zamówienia' })).toBeVisible();
		await expect(page.locator('button[aria-controls="mobile-menu"]')).toBeHidden();
		await expect(page.getByRole('menuitem', { name: 'Wyloguj się' })).toHaveCount(0);

		await header.getByRole('button', { name: 'Konto' }).click();
		await expect(page.getByRole('menuitem')).toHaveText(['Profil', 'Wyloguj się']);
	});
});

test('a guest is redirected to the login page', async ({ page }) => {
	await setupApp(page, { signedIn: false });
	await page.goto('/catalog');
	await expect(page).toHaveURL(/\/login$/);
});
