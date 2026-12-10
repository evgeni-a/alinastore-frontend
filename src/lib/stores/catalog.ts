import { get, writable } from 'svelte/store';
import type { Product } from '$lib/types';
import { authenticatedFetch } from '$lib/utils/api';
import { token } from '$lib/stores/auth';

// Catalog kept in memory between page visits: returning from a product page renders
// the list immediately, which lets the browser restore the scroll position.
export const catalogProducts = writable<Product[] | null>(null);

// Image URLs are presigned and prices can change, so the cache is short-lived
const MAX_AGE_MS = 5 * 60 * 1000;
let loadedAt = 0;
let inFlight: Promise<Product[]> | null = null;

// Never show one account's prices to another one
token.subscribe(() => {
	catalogProducts.set(null);
	loadedAt = 0;
});

export async function loadCatalog(force = false): Promise<Product[]> {
	const cached = get(catalogProducts);
	if (!force && cached && Date.now() - loadedAt < MAX_AGE_MS) return cached;
	if (inFlight) return inFlight;

	inFlight = authenticatedFetch<Product[]>('/client/products')
		.then((response) => {
			const products = Array.isArray(response) ? response : [];
			catalogProducts.set(products);
			loadedAt = Date.now();
			return products;
		})
		.finally(() => {
			inFlight = null;
		});
	return inFlight;
}
