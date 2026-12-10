<script lang="ts">
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { Card, Button, Alert } from 'flowbite-svelte';
	import QuantityInput from '$lib/components/QuantityInput.svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';
	import { setCartFromOrder } from '$lib/stores/cart';
	import { catalogProducts, loadCatalog } from '$lib/stores/catalog';
	import { fmt } from '$lib/utils/format';
	import { localizeProduct } from '$lib/utils/product';
	import type { Order, OrderConfirmation, Product } from '$lib/types';

	let cart = $state<Order | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let submitting = $state(false);
	let confirmedOrderId = $state<string | null>(null);

	onMount(async () => {
		// Catalog is only used for localized names and links to product pages
		loadCatalog().catch(() => {});
		await loadCart();
	});

	let productBySku = $derived.by(() => {
		const map = new Map<string, Product>();
		for (const product of $catalogProducts ?? []) {
			for (const sku of product.skus) map.set(sku.skuId, product);
		}
		return map;
	});

	function applyCart(order: Order) {
		cart = order;
		setCartFromOrder(order);
	}

	async function loadCart() {
		loading = true;
		error = null;

		try {
			applyCart(await authenticatedFetch<Order>('/client/cart'));
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.message || $_('cart.loadError');
		} finally {
			loading = false;
		}
	}

	async function updateQuantity(skuId: string, newQuantity: number) {
		if (newQuantity < 1) return;

		error = null;

		try {
			applyCart(
				await authenticatedFetch<Order>('/client/cart', {
					method: 'PATCH',
					body: JSON.stringify({ skuId, quantity: newQuantity })
				})
			);
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.message || $_('cart.updateError');
		}
	}

	async function removeItem(skuId: string) {
		error = null;

		try {
			applyCart(
				await authenticatedFetch<Order>(`/client/cart/${skuId}`, {
					method: 'DELETE'
				})
			);
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.message || $_('cart.deleteError');
		}
	}

	async function submitOrder() {
		if (!cart || cart.items.length === 0) return;

		submitting = true;
		error = null;

		try {
			const confirmation = await authenticatedFetch<OrderConfirmation>('/client/order/submit', {
				method: 'POST'
			});
			confirmedOrderId = confirmation.orderId;
			await loadCart();
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.message || $_('cart.orderError');
		} finally {
			submitting = false;
		}
	}
</script>

<div class="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
	<h1 class="mb-4 text-2xl font-bold text-gray-900 sm:mb-8 sm:text-3xl">{$_('cart.title')}</h1>

	{#if error}
		<Alert color="red" class="mb-4">
			{error}
		</Alert>
	{/if}

	{#if confirmedOrderId}
		<Alert color="green" class="mb-4">
			<span class="font-medium">{$_('cart.orderSubmitted')}</span>
			{$_('cart.orderNumber')}: {confirmedOrderId}
		</Alert>
	{/if}

	{#if loading}
		<div class="text-center py-12">
			<p class="text-gray-600">{$_('common.loading')}</p>
		</div>
	{:else if !cart || cart.items.length === 0}
		<Card class="max-w-none">
			<div class="text-center py-12">
				<p class="text-gray-600 text-lg mb-6">{$_('cart.emptyCart')}</p>
				<Button href="/catalog" color="light">{$_('cart.backToCatalog')}</Button>
			</div>
		</Card>
	{:else}
		<Card class="max-w-none p-4 sm:p-6">
			<h5 class="text-xl font-bold mb-2">{$_('cart.yourCart')}</h5>

			<ul class="divide-y divide-gray-100">
				{#each cart.items as item (item.skuId)}
					{@const product = productBySku.get(item.skuId)}
					{@const name = product ? localizeProduct(product, $fmt.locale).name : item.productName}
					{@const size = $fmt.packSize(item)}
					{@const per100 = $fmt.per100Ml(item.price, item, cart.currency)}
					<li class="py-4" data-testid="cart-item">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								{#if product}
									<a href="/product/{product.id}" class="font-medium text-gray-900 hover:text-pink-700">
										{name}
									</a>
								{:else}
									<p class="font-medium text-gray-900">{name}</p>
								{/if}
								{#if size}
									<p class="text-sm text-gray-600">{size}</p>
								{/if}
								<!-- Unit prices describe one pack and do not depend on the quantity -->
								<p class="mt-1 text-sm text-gray-600">
									{$_('cart.unitPrice')}:
									<span class="font-medium text-gray-900">{$fmt.money(item.price, cart.currency)}</span>
								</p>
								{#if per100}
									<p class="text-sm text-gray-500" data-testid="price-per-100">{per100}</p>
								{/if}
							</div>
							<p class="shrink-0 text-lg font-bold text-gray-900" data-testid="cart-item-total">
								{$fmt.money(item.total, cart.currency)}
							</p>
						</div>
						<div class="mt-3 flex items-center justify-between gap-3">
							<QuantityInput
								value={item.quantity}
								label={$_('cart.quantity')}
								onchange={(v) => updateQuantity(item.skuId, v)}
							/>
							<Button
								color="light"
								class="h-11"
								aria-label={$_('cart.remove', { values: { name } })}
								onclick={() => removeItem(item.skuId)}
							>
								{$_('common.delete')}
							</Button>
						</div>
					</li>
				{/each}
			</ul>

			<div class="border-t border-gray-200 pt-6">
				<div class="flex justify-between items-center mb-6">
					<span class="text-xl font-bold text-gray-900">{$_('cart.total')}:</span>
					<span class="text-2xl font-bold text-gray-900">
						{$fmt.money(cart.total, cart.currency)}
					</span>
				</div>

				<div class="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
					<Button href="/catalog" color="light">{$_('cart.backToCatalog')}</Button>
					<Button color="primary" size="lg" onclick={submitOrder} disabled={submitting}>
						{submitting ? $_('common.loading') : $_('cart.submitOrder')}
					</Button>
				</div>
			</div>
		</Card>
	{/if}
</div>
