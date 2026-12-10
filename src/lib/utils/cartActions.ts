import type { Order } from '$lib/types';
import { authenticatedFetch } from '$lib/utils/api';
import { setCartFromOrder } from '$lib/stores/cart';

/** Adds a SKU to the draft order (the existing cart mechanism) and refreshes the header badge. */
export async function addToCart(skuId: string, quantity: number): Promise<Order> {
	const order = await authenticatedFetch<Order>('/client/cart', {
		method: 'POST',
		body: JSON.stringify({ skuId, quantity })
	});
	setCartFromOrder(order);
	return order;
}
