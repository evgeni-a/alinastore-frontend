import { expect, test } from '@playwright/test';
import { NBSP, setupApp } from './mockApi';

test.use({ viewport: { width: 393, height: 852 } });

test('order history shows date, status, total and items; the technical number is in the details', async ({ page }) => {
	await setupApp(page);
	await page.goto('/orders');
	const order = page.getByTestId('order-card');

	await expect(order.getByRole('heading')).toHaveText('2 lipca 2026');
	await expect(order.getByText('Zrealizowane')).toBeVisible();
	await expect(order.getByTestId('order-total')).toHaveText(`370,00${NBSP}zł`);
	// Historical line total, current localized name
	await expect(order.getByRole('link', { name: 'Mleczko oczyszczające' })).toBeVisible();
	await expect(order.getByText(`220,00${NBSP}zł`)).toBeVisible();

	// A missing price is not rendered as 0,00 zł and nothing is labelled as a gift
	const legacy = order.getByRole('listitem').filter({ hasText: 'Legacy item' });
	await expect(legacy).toContainText('—');
	await expect(order).not.toContainText(new RegExp(`(^|\\D)0,00${NBSP}zł`));

	const orderNumber = order.getByText('11111111-2222-3333-4444-555555555555');
	await expect(orderNumber).toBeHidden();
	await order.getByText('Szczegóły zamówienia').click();
	await expect(orderNumber).toBeVisible();
});

test('buy again explains price changes and unavailable items before confirming', async ({ page }) => {
	const api = await setupApp(page, { cart: [{ skuId: 'sku-milk', quantity: 1 }, { skuId: 'sku-toner', quantity: 1 }] });
	await page.goto('/orders');
	const trigger = page.getByRole('button', { name: 'Kup ponownie' });
	await trigger.click();

	const dialog = page.getByRole('dialog');
	const lines = dialog.getByTestId('reorder-line');
	await expect(lines).toHaveCount(2);
	await expect(lines.nth(0)).toContainText('Mleczko oczyszczające');
	await expect(lines.nth(0)).toContainText(`120,50${NBSP}zł`);
	await expect(lines.nth(0)).toContainText(`Cena się zmieniła · Poprzednio: 110,00${NBSP}zł`);
	await expect(lines.nth(0)).toContainText('W koszyku masz już 1 szt.');
	await expect(lines.nth(1)).toContainText('Niedostępny — nie zostanie dodany');
	await expect(dialog.getByTestId('reorder-total')).toHaveText(`241,00${NBSP}zł`);
	expect(api.reorderPosts).toBe(0);

	// Escape cancels without touching the cart and returns focus to the button
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
	await expect(trigger).toBeFocused();
	expect(api.reorderPosts).toBe(0);

	// Confirm with a double click while the request is slow: only one request is sent
	api.reorderDelayMs = 600;
	await trigger.click();
	const confirm = dialog.getByRole('button', { name: 'Dodaj dostępne do koszyka' });
	await confirm.dblclick();
	await expect(dialog.getByRole('button', { name: 'Dodawanie…' })).toBeDisabled();
	await expect(page.getByText('Dodano do koszyka. Liczba pozycji: 1')).toBeVisible();
	expect(api.reorderPosts).toBe(1);

	// Existing cart items are kept, the repeated one is summed, the order itself is unchanged
	expect(api.cart).toMatchObject([
		{ skuId: 'sku-milk', quantity: 3, price: 120.5 },
		{ skuId: 'sku-toner', quantity: 1 }
	]);
	await expect(page.getByTestId('order-total')).toHaveText(`370,00${NBSP}zł`);

	await page.getByRole('link', { name: 'Przejdź do koszyka' }).click();
	await expect(page.getByTestId('cart-item')).toHaveCount(2);
});

test('cart shows unit price and a quantity-independent price per 100 ml', async ({ page }) => {
	await setupApp(page, { cart: [{ skuId: 'sku-milk', quantity: 1 }, { skuId: 'sku-powder', quantity: 2 }] });
	await page.goto('/cart');
	const milk = page.getByTestId('cart-item').filter({ hasText: 'Mleczko oczyszczające' });
	await expect(milk.getByTestId('price-per-100')).toHaveText(`60,25${NBSP}zł${NBSP}/${NBSP}100${NBSP}ml`);
	await expect(milk.getByTestId('cart-item-total')).toHaveText(`120,50${NBSP}zł`);

	await milk.getByRole('button', { name: 'Zwiększ ilość' }).click();
	await expect(milk.getByTestId('cart-item-total')).toHaveText(`241,00${NBSP}zł`);
	await expect(milk.getByTestId('price-per-100')).toHaveText(`60,25${NBSP}zł${NBSP}/${NBSP}100${NBSP}ml`);

	const powder = page.getByTestId('cart-item').filter({ hasText: 'Herbs Powder' });
	await expect(powder.getByTestId('price-per-100')).toHaveCount(0);
});

for (const width of [360, 393, 1440]) {
	test(`no horizontal overflow at ${width} px with long names and a filled cart`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await setupApp(page, { locale: 'uk', cart: [{ skuId: 'sku-emulsion', quantity: 2 }, { skuId: 'sku-gel-500', quantity: 1 }] });
		for (const path of ['/catalog', '/product/p-emulsion', '/cart', '/orders']) {
			await page.goto(path);
			await expect(page.locator('main h1').first()).toBeVisible();
			await page.waitForLoadState('networkidle');
			expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);
		}
	});
}

// Regression: pages rendered before the translations were loaded and stayed blank
for (const path of ['/orders', '/cart', '/profile', '/catalog', '/product/p-milk']) {
	test(`direct load of ${path} renders even when translations arrive late`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(String(error)));
		await setupApp(page);
		// Delay every lazily loaded chunk (the locale messages are among them)
		await page.route('**/_app/immutable/chunks/**', async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 150));
			await route.continue();
		});
		await page.goto(path);
		await expect(page.locator('main h1').first()).toBeVisible();
		expect(errors).toEqual([]);
	});
}
