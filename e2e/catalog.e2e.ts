import { expect, test, type Locator, type Page } from '@playwright/test';
import { NBSP, setupApp } from './mockApi';

const PER_100 = `${NBSP}/${NBSP}100${NBSP}ml`;

function card(page: Page, name: string): Locator {
	return page.getByTestId('product-card').filter({ has: page.getByRole('heading', { name, exact: true }) });
}

async function openCatalog(page: Page, query = '') {
	await page.goto(`/catalog${query}`);
	await expect(page.getByTestId('product-card').first()).toBeVisible();
}

test.describe('catalog prices', () => {
	test.use({ viewport: { width: 393, height: 852 } });

	test('shows localized names, pack price and price per 100 ml (reference cases)', async ({ page }) => {
		await setupApp(page);
		await openCatalog(page);

		const milk = card(page, 'Mleczko oczyszczające');
		await expect(milk.getByText(`Do skóry normalnej i suchej · 200${NBSP}ml`)).toBeVisible();
		await expect(milk.getByTestId('pack-price')).toHaveText(`120,50${NBSP}zł`);
		await expect(milk.getByTestId('price-per-100')).toContainText(`60,25${NBSP}zł${PER_100}`);

		const toner = card(page, 'Tonik bezalkoholowy');
		await expect(toner.getByTestId('pack-price')).toHaveText(`120,00${NBSP}zł`);
		await expect(toner.getByTestId('price-per-100')).toContainText(`60,00${NBSP}zł${PER_100}`);

		const emulsion = card(page, 'Nawilżająca emulsja do twarzy 24H SPF 8');
		await expect(emulsion.getByTestId('pack-price')).toHaveText(`160,00${NBSP}zł`);
		await expect(emulsion.getByTestId('price-per-100')).toContainText(`320,00${NBSP}zł${PER_100}`);
	});

	test('switching the pack size updates volume, price and price per 100 ml together', async ({ page }) => {
		await setupApp(page);
		await openCatalog(page);
		const gel = card(page, 'Dermo Control – żel oczyszczający');

		// Smallest pack first; it carries the customer's personal price
		await expect(gel.getByRole('radio', { name: `250${NBSP}ml` })).toBeChecked();
		await expect(gel.getByText('Twoja cena')).toBeVisible();
		await expect(gel.getByTestId('pack-price')).toHaveText(`80,00${NBSP}zł`);
		await expect(gel.getByTestId('price-per-100')).toContainText(`32,00${NBSP}zł${PER_100}`);

		// "0,5 l" is shown as 500 ml and converted for the calculation
		await gel.getByText(`500${NBSP}ml`).click();
		await expect(gel.getByText('Twoja cena')).toHaveCount(0);
		await expect(gel.getByTestId('pack-price')).toHaveText(`288,00${NBSP}zł`);
		await expect(gel.getByTestId('price-per-100')).toContainText(`57,60${NBSP}zł${PER_100}`);

		// Quantity of identical packs does not change the price per 100 ml
		await gel.getByRole('button', { name: 'Zwiększ ilość' }).click();
		await expect(gel.getByTestId('price-per-100')).toContainText(`57,60${NBSP}zł${PER_100}`);
	});

	test('hides price per 100 ml for products sold by weight and keeps the original name without a translation', async ({ page }) => {
		await setupApp(page);
		await openCatalog(page);
		const powder = card(page, 'Herbs Powder');
		await expect(powder.getByText(`50${NBSP}g`)).toBeVisible();
		await expect(powder.getByTestId('pack-price')).toHaveText(`99,00${NBSP}zł`);
		await expect(powder.getByTestId('price-per-100')).toHaveCount(0);
	});

	test('uses the format of the selected language', async ({ page }) => {
		await setupApp(page, { locale: 'ru' });
		await openCatalog(page);
		const milk = card(page, 'Очищающее молочко');
		await expect(milk.getByTestId('pack-price')).toHaveText(`120,50${NBSP}zł`);
		await expect(milk.getByTestId('price-per-100')).toContainText(`60,25${NBSP}zł${NBSP}/${NBSP}100${NBSP}мл`);
	});
});

test.describe('catalog filters', () => {
	test.use({ viewport: { width: 1440, height: 900 } });

	test('filters by product type, brand and line, searches by the original name', async ({ page }) => {
		await setupApp(page);
		await openCatalog(page);
		await expect(page.getByTestId('product-card')).toHaveCount(17);

		await page.getByRole('button', { name: 'Toniki', exact: true }).click();
		await expect(page.getByTestId('product-card')).toHaveCount(1);
		await expect(page).toHaveURL(/type=toner/);
		await page.getByRole('button', { name: 'Wszystkie', exact: true }).click();

		await page.getByLabel('Marka').selectOption({ label: "Gerard's" });
		await expect(page.getByTestId('product-card')).toHaveCount(3);
		await page.getByLabel('Linia').selectOption({ label: 'AQUASENSE' });
		await expect(page.getByTestId('product-card')).toHaveCount(2);
		await expect(page).toHaveURL(/brand=brand-gerards.*line=line-aquasense/);

		// Changing the brand drops a line that belongs to another brand
		await page.getByLabel('Marka').selectOption({ label: 'Renew' });
		await expect(page.getByTestId('product-card')).toHaveCount(14);
		await expect(page).not.toHaveURL(/line=/);

		await page.getByRole('button', { name: 'Wyczyść filtry' }).click();
		await page.getByLabel('Szukaj produktu').fill('alcohol-free');
		await expect(page.getByTestId('product-card')).toHaveCount(1);
		await expect(card(page, 'Tonik bezalkoholowy')).toBeVisible();

		await page.getByLabel('Szukaj produktu').fill('no such product');
		await expect(page.getByText('Brak produktów spełniających wybrane kryteria')).toBeVisible();
	});

	test('sorts by price in both directions', async ({ page }) => {
		await setupApp(page);
		await openCatalog(page);
		const prices = () => page.getByTestId('pack-price').allTextContents();

		await page.getByLabel('Sortowanie').selectOption('price_asc');
		await expect(page).toHaveURL(/sort=price_asc/);
		expect((await prices()).slice(0, 3)).toEqual([`80,00${NBSP}zł`, `99,00${NBSP}zł`, `120,00${NBSP}zł`]);

		await page.getByLabel('Sortowanie').selectOption('price_desc');
		expect((await prices())[0]).toBe(`310,00${NBSP}zł`);
	});

	test('keeps three columns on a wide screen with actions aligned to the card bottom', async ({ page }) => {
		await setupApp(page);
		await openCatalog(page);
		const boxes = await page.getByTestId('product-card').evaluateAll((cards) =>
			cards.slice(0, 3).map((el) => {
				const button = el.querySelector('button[aria-label^="Dodaj do koszyka"]')!;
				return { top: el.getBoundingClientRect().top, buttonBottom: button.getBoundingClientRect().bottom };
			})
		);
		expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBe(1);
		expect(new Set(boxes.map((b) => Math.round(b.buttonBottom))).size).toBe(1);
	});
});

test.describe('category → product → cart → back', () => {
	test.use({ viewport: { width: 393, height: 852 } });

	test('restores the selected category, sorting and scroll position', async ({ page }) => {
		const api = await setupApp(page);
		await openCatalog(page);
		await page.getByRole('button', { name: 'Kremy', exact: true }).click();
		await page.getByLabel('Sortowanie').selectOption('price_asc');
		await expect(page.getByTestId('product-card')).toHaveCount(13);

		const target = page.getByTestId('product-card').nth(8);
		await target.scrollIntoViewIfNeeded();
		const scrollBefore = await page.evaluate(() => window.scrollY);
		expect(scrollBefore).toBeGreaterThan(500);
		const name = await target.getByRole('heading').innerText();

		// The name opens the product page...
		await target.getByRole('link', { name }).click();
		await expect(page).toHaveURL(/\/product\/p-cream-/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);

		// ...where the product can be added to the cart
		await page.getByRole('button', { name: 'Zwiększ ilość' }).click();
		await page.getByRole('button', { name: 'Dodaj do koszyka' }).click();
		await expect(page.getByRole('link', { name: 'Przejdź do koszyka' })).toBeVisible();
		await expect(page.getByTestId('cart-count')).toHaveText('1');
		expect(api.cart[0].quantity).toBe(2);

		await expect(page).toHaveTitle(`${name} · Alina Store`);

		await page.getByRole('link', { name: 'Wróć do katalogu' }).click();
		await expect(page).toHaveURL(/\/catalog\?type=cream&sort=price_asc/);
		await expect(page).toHaveTitle('Alina Store');
		await expect(page.getByRole('button', { name: 'Kremy', exact: true })).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByLabel('Sortowanie')).toHaveValue('price_asc');
		await expect(page.getByTestId('product-card')).toHaveCount(13);
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(scrollBefore, -1);
	});

	test('quick add from the catalog does not leave the page', async ({ page }) => {
		const api = await setupApp(page);
		await openCatalog(page);
		const milk = card(page, 'Mleczko oczyszczające');
		await milk.getByRole('button', { name: 'Zwiększ ilość' }).click();
		await milk.getByRole('button', { name: 'Dodaj do koszyka: Mleczko oczyszczające' }).click();
		await expect(milk.getByText('Dodano')).toBeVisible();
		await expect(page).toHaveURL(/\/catalog$/);
		await expect(page.getByTestId('cart-count')).toHaveText('1');
		expect(api.cart).toMatchObject([{ skuId: 'sku-milk', quantity: 2 }]);
	});
});
