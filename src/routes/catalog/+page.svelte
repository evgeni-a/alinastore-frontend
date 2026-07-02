<script lang="ts">
	import { onMount } from 'svelte';
	import { _, isLoading as i18nLoading } from 'svelte-i18n';
	import { Card, Button, Input, Alert } from 'flowbite-svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';
	import { setCartFromOrder } from '$lib/stores/cart';
	import { formatPrice } from '$lib/utils/format';
	import { primaryImage, type Product, type Order } from '$lib/types';

	let products = $state<Product[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let quantities = $state<Record<string, number>>({});
	let successTimeout: ReturnType<typeof setTimeout> | undefined;

	onMount(async () => {
		await loadProducts();
	});

	async function loadProducts() {
		loading = true;
		error = null;

		try {
			const response = await authenticatedFetch<Product[]>('/client/products');
			products = Array.isArray(response) ? response : [];
			products.forEach((product) => {
				(product.skus ?? []).forEach((sku) => {
					quantities[sku.skuId] = 1;
				});
			});
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.message || $_('catalog.loadError');
		} finally {
			loading = false;
		}
	}

	async function addToCart(skuId: string) {
		error = null;

		const quantity = quantities[skuId] || 1;

		try {
			const order = await authenticatedFetch<Order>('/client/cart', {
				method: 'POST',
				body: JSON.stringify({ skuId, quantity })
			});
			setCartFromOrder(order);
			successMessage = $_('catalog.addedToCart');
			clearTimeout(successTimeout);
			successTimeout = setTimeout(() => {
				successMessage = null;
			}, 3000);
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.message || $_('common.error');
		}
	}

	function updateQuantity(skuId: string, value: number) {
		quantities[skuId] = Math.max(1, value);
	}
</script>

{#if $i18nLoading}
	<div class="text-center py-12">
		<p class="text-gray-600">Loading...</p>
	</div>
{:else}
	<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
		<h1 class="text-3xl font-bold text-gray-900 mb-8">{$_('catalog.title')}</h1>

		{#if error}
			<Alert color="red" class="mb-4">
				{error}
			</Alert>
		{/if}

		{#if successMessage}
			<div class="fixed top-4 right-4 z-50">
				<Alert color="green" class="shadow-lg">
					{successMessage}
				</Alert>
			</div>
		{/if}

		{#if loading}
			<div class="text-center py-12">
				<p class="text-gray-600">{$_('common.loading')}</p>
			</div>
		{:else if products.length === 0}
			<div class="text-center py-12">
				<p class="text-gray-600">{$_('catalog.noProducts')}</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				{#each products as product (product.id)}
					{@const imageUrl = product.skus?.length ? primaryImage(product.skus[0]) : null}
					<Card class="overflow-hidden">
						{#if imageUrl}
							<img
								src={imageUrl}
								alt={product.name}
								loading="lazy"
								class="w-full h-48 object-contain bg-white rounded-t-lg mb-2"
							/>
						{/if}
						<h5 class="mb-2 text-xl font-bold tracking-tight text-gray-900">
							{product.name}
						</h5>
						<div class="space-y-3">
							{#each product.skus as sku (sku.skuId)}
								<div class="border-t pt-3">
									<div class="flex justify-between items-start mb-2">
										<div>
											{#if sku.variant}
												<p class="font-medium text-gray-900">{sku.variant}</p>
											{/if}
											<p class="text-sm text-gray-900">
												{$_('catalog.yourPrice')}:
												<span class="font-semibold">{formatPrice(sku.price)}</span>
											</p>
											{#if sku.recommendedPrice}
												<p class="text-xs text-gray-500">
													{$_('catalog.recommendedPrice')}: {formatPrice(sku.recommendedPrice)}
												</p>
											{/if}
										</div>
									</div>
									<div class="flex gap-2 items-center">
										<div class="flex-1">
											<label for="qty-{sku.skuId}" class="text-sm text-gray-600 block mb-1"
												>{$_('catalog.quantity')}:</label
											>
											<Input
												id="qty-{sku.skuId}"
												type="number"
												min="1"
												value={quantities[sku.skuId]}
												oninput={(e: Event) =>
													updateQuantity(
														sku.skuId,
														parseInt((e.target as HTMLInputElement).value) || 1
													)}
												class="w-full"
												size="sm"
											/>
										</div>
										<Button size="sm" class="self-end" onclick={() => addToCart(sku.skuId)}>
											{$_('catalog.addToCart')}
										</Button>
									</div>
								</div>
							{/each}
						</div>
					</Card>
				{/each}
			</div>
		{/if}
	</div>
{/if}
