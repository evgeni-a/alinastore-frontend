import type { Page, Route } from '@playwright/test';

// In-memory stand-in for /api/client/*: enough behaviour for the storefront flows
// (catalog, product page, cart, order history, "buy again").

const GERARDS = { id: 'brand-gerards', name: "Gerard's" };
const RENEW = { id: 'brand-renew', name: 'Renew' };
const AQUASENSE = { id: 'line-aquasense', name: 'AQUASENSE' };
const MUST_HAVE = { id: 'line-must-have', name: 'MUST-HAVE VISO/FACE' };
const DERMO = { id: 'line-dermo', name: 'DERMOCONTROL' };
const CLEANSING = { id: 'cat-cleansing', name: 'Oczyszczanie', code: 'cleansing' };
const TONER = { id: 'cat-toner', name: 'Toniki', code: 'toner' };
const CREAM = { id: 'cat-cream', name: 'Kremy', code: 'cream' };
const SPF = { id: 'cat-spf', name: 'SPF', code: 'spf' };

function tr(pl: [string, string | null], en: [string, string | null], uk: string, ru: string) {
	return {
		pl: { name: pl[0], purpose: pl[1] },
		en: { name: en[0], purpose: en[1] },
		uk: { name: uk, purpose: null },
		ru: { name: ru, purpose: null }
	};
}

function sku(skuId: string, variant: string | null, price: number, personalPrice = false) {
	return { skuId, variant, price, personalPrice, allowedNotPro: true, images: [], skuCode: skuId.toUpperCase() };
}

export const PRODUCTS = [
	{
		id: 'p-milk',
		name: 'Cleansing milk for normal to dry skin',
		brand: GERARDS,
		line: AQUASENSE,
		categories: [CLEANSING],
		currency: 'PLN',
		translations: tr(
			['Mleczko oczyszczające', 'Do skóry normalnej i suchej'],
			['Cleansing milk', 'For normal to dry skin'],
			'Очищувальне молочко',
			'Очищающее молочко'
		),
		skus: [sku('sku-milk', '200ml', 120.5)]
	},
	{
		id: 'p-toner',
		name: 'Alcohol-free toner for normal to dry skin',
		brand: GERARDS,
		line: AQUASENSE,
		categories: [TONER],
		currency: 'PLN',
		translations: tr(
			['Tonik bezalkoholowy', 'Do skóry normalnej i suchej'],
			['Alcohol-free toner', 'For normal to dry skin'],
			'Тонік без спирту',
			'Тоник без спирта'
		),
		skus: [sku('sku-toner', '200 ml', 120)]
	},
	{
		id: 'p-emulsion',
		name: 'Face moisturising emulsion 24H - SPF 8',
		brand: GERARDS,
		line: MUST_HAVE,
		categories: [CREAM, SPF],
		currency: 'PLN',
		translations: tr(
			['Nawilżająca emulsja do twarzy 24H SPF 8', null],
			['Moisturising face emulsion 24H SPF 8', null],
			'Зволожувальна емульсія для обличчя 24H SPF 8',
			'Увлажняющая эмульсия для лица 24H SPF 8'
		),
		skus: [sku('sku-emulsion', '50ml', 160)]
	},
	{
		id: 'p-gel',
		name: 'Dermo control Cleansing Gel',
		brand: RENEW,
		line: DERMO,
		categories: [CLEANSING],
		currency: 'PLN',
		translations: tr(
			['Dermo Control – żel oczyszczający', 'Do cery tłustej i mieszanej'],
			['Dermo Control – cleansing gel', 'For oily and combination skin'],
			'Dermo Control – очищувальний гель',
			'Dermo Control – очищающий гель'
		),
		// Legacy litres notation + a personal (client group) price on the small pack
		skus: [sku('sku-gel-500', '0,5 l', 288), sku('sku-gel-250', '250 ml', 80, true)]
	},
	{
		id: 'p-powder',
		name: 'Herbs Powder',
		brand: RENEW,
		line: DERMO,
		categories: [],
		currency: 'PLN',
		// No translation on purpose: the original name must be shown
		translations: {},
		skus: [sku('sku-powder', '50 g', 99)]
	},
	// Filler creams so that the catalog is long enough to scroll
	...Array.from({ length: 12 }, (_, i) => ({
		id: `p-cream-${i + 1}`,
		name: `Regenerating face cream No. ${i + 1}`,
		brand: RENEW,
		line: DERMO,
		categories: [CREAM],
		currency: 'PLN',
		translations: tr(
			[`Regenerujący krem do twarzy nr ${i + 1}`, null],
			[`Regenerating face cream No. ${i + 1}`, null],
			`Відновлювальний крем для обличчя № ${i + 1}`,
			`Восстанавливающий крем для лица № ${i + 1}`
		),
		skus: [sku(`sku-cream-${i + 1}`, '50 ml', 200 + i * 10)]
	}))
];

interface CartItem {
	id: string;
	skuId: string;
	productName: string;
	variant: string | null;
	quantity: number;
	price: number | null;
	total: number | null;
}

export interface MockApi {
	cart: CartItem[];
	// Number of POST /orders/{id}/reorder requests the "server" received
	reorderPosts: number;
	// Artificial delay of the reorder POST, to exercise the double-click guard
	reorderDelayMs: number;
}

const ORDER_ID = '11111111-2222-3333-4444-555555555555';

function findSku(skuId: string) {
	for (const product of PRODUCTS) {
		const found = product.skus.find((s) => s.skuId === skuId);
		if (found) return { product, sku: found };
	}
	return null;
}

function cartDto(api: MockApi) {
	return {
		id: 'draft',
		userId: 'user-1',
		status: 'DRAFT',
		total: api.cart.reduce((sum, item) => sum + (item.total ?? 0), 0),
		submittedAt: null,
		items: api.cart,
		currency: 'PLN'
	};
}

function put(api: MockApi, skuId: string, quantity: number, add: boolean) {
	const found = findSku(skuId)!;
	const existing = api.cart.find((item) => item.skuId === skuId);
	if (existing) {
		existing.quantity = add ? existing.quantity + quantity : quantity;
		existing.price = found.sku.price;
		existing.total = found.sku.price * existing.quantity;
	} else {
		api.cart.push({
			id: `item-${skuId}`,
			skuId,
			productName: found.product.name,
			variant: found.sku.variant,
			quantity,
			price: found.sku.price,
			total: found.sku.price * quantity
		});
	}
}

// Past order: milk was 110.00 back then (120.50 today), the serum is no longer sold,
// and one legacy line has no stored price at all.
const ORDERS = [
	{
		id: ORDER_ID,
		userId: 'user-1',
		status: 'COMPLETED',
		total: 370,
		submittedAt: '2026-07-02T10:15:00Z',
		currency: 'PLN',
		items: [
			{ id: 'oi-1', skuId: 'sku-milk', productName: 'Cleansing milk for normal to dry skin', variant: '200ml', quantity: 2, price: 110, total: 220 },
			{ id: 'oi-2', skuId: 'sku-gone', productName: 'Discontinued serum', variant: '30 ml', quantity: 1, price: 150, total: 150 },
			{ id: 'oi-3', skuId: 'sku-legacy', productName: 'Legacy item', variant: '1 szt', quantity: 1, price: null, total: null }
		]
	}
];

function reorderPreview(api: MockApi) {
	const inCart = api.cart.find((item) => item.skuId === 'sku-milk')?.quantity ?? 0;
	return {
		orderId: ORDER_ID,
		currency: 'PLN',
		total: 241,
		lines: [
			{ skuId: 'sku-milk', productId: 'p-milk', productName: 'Cleansing milk for normal to dry skin', variant: '200ml', quantity: 2, originalPrice: 110, currentPrice: 120.5, personalPrice: false, cartQuantity: inCart, status: 'PRICE_CHANGED', translations: PRODUCTS[0].translations },
			{ skuId: 'sku-gone', productId: 'p-gone', productName: 'Discontinued serum', variant: '30 ml', quantity: 1, originalPrice: 150, currentPrice: null, personalPrice: false, cartQuantity: 0, status: 'UNAVAILABLE', translations: {} }
		]
	};
}

function fakeJwt(): string {
	const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
	const now = Math.floor(Date.now() / 1000);
	return [
		encode({ alg: 'RS256', typ: 'JWT' }),
		encode({ sub: 'user-1', email: 'klientka@example.com', name: 'Test Klientka', roles: ['ROLE_USER'], iat: now, exp: now + 3600 }),
		'signature'
	].join('.');
}

/**
 * Signs the browser in (the frontend only decodes the JWT) and mocks the client API.
 * Returns the mutable server state so tests can seed the cart and inspect requests.
 */
export async function setupApp(
	page: Page,
	options: { locale?: string; cart?: Array<{ skuId: string; quantity: number }>; signedIn?: boolean } = {}
): Promise<MockApi> {
	const api: MockApi = { cart: [], reorderPosts: 0, reorderDelayMs: 0 };
	for (const item of options.cart ?? []) put(api, item.skuId, item.quantity, false);

	await page.addInitScript(
		({ token, locale }) => {
			// Runs on every document load: keep an explicit language switch made by the test
			if (!document.cookie.includes('locale=')) document.cookie = `locale=${locale};path=/`;
			localStorage.setItem('cookiesAccepted', 'true');
			if (token) localStorage.setItem('auth_token', token);
		},
		{ token: options.signedIn === false ? null : fakeJwt(), locale: options.locale ?? 'pl' }
	);

	const json = (route: Route, body: unknown, status = 200) =>
		route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

	await page.route('**/api/client/**', async (route) => {
		const request = route.request();
		const method = request.method();
		const path = new URL(request.url()).pathname.replace(/^\/api\/client/, '');

		if (path === '/products') return json(route, PRODUCTS);
		const productMatch = path.match(/^\/products\/(.+)$/);
		if (productMatch) {
			const product = PRODUCTS.find((p) => p.id === productMatch[1]);
			if (!product) return route.fulfill({ status: 404 });
			return json(route, { ...product, description: null, ingredients: 'Aqua, Glycerin, Tocopherol' });
		}
		if (path === '/cart' && method === 'GET') return json(route, cartDto(api));
		if (path === '/cart' && (method === 'POST' || method === 'PATCH')) {
			const body = request.postDataJSON() as { skuId: string; quantity: number };
			put(api, body.skuId, body.quantity, false);
			return json(route, cartDto(api));
		}
		const removeMatch = path.match(/^\/cart\/(.+)$/);
		if (removeMatch && method === 'DELETE') {
			api.cart = api.cart.filter((item) => item.skuId !== removeMatch[1]);
			return json(route, cartDto(api));
		}
		if (path === '/orders') return json(route, ORDERS);
		if (path === `/orders/${ORDER_ID}/reorder` && method === 'GET') return json(route, reorderPreview(api));
		if (path === `/orders/${ORDER_ID}/reorder` && method === 'POST') {
			api.reorderPosts++;
			if (api.reorderDelayMs) await new Promise((resolve) => setTimeout(resolve, api.reorderDelayMs));
			put(api, 'sku-milk', 2, true);
			return json(route, { cart: cartDto(api), addedLines: 1, skippedLines: 1 });
		}
		if (path === '/profile') {
			return json(route, { name: 'Test Klientka', email: 'klientka@example.com', phone: '501234567', privacyAccepted: true });
		}
		return route.fulfill({ status: 404 });
	});

	return api;
}

export const NBSP = ' ';
