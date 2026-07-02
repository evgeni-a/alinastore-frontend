import { writable } from 'svelte/store';
import type { Order } from '$lib/types';
import { authenticatedFetch } from '$lib/utils/api';

// Number of positions in the draft order, shown as a badge in the header
export const cartCount = writable(0);

export function setCartFromOrder(order: Order): void {
	cartCount.set(order.items?.length ?? 0);
}

export async function refreshCartCount(): Promise<void> {
	try {
		const order = await authenticatedFetch<Order>('/client/cart');
		setCartFromOrder(order);
	} catch {
		// Badge is non-critical; ignore failures (e.g. right after logout)
	}
}
