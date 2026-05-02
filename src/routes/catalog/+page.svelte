<script lang="ts">
	import { onMount } from 'svelte';
	import { _, isLoading as i18nLoading } from 'svelte-i18n';
	import { Card, Button, Input, Alert } from 'flowbite-svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';

	interface SKU {
		skuId: string;
		variant: string | null;
		price: number;
		recommendedPrice?: number;
		allowedNotPro?: boolean;
		images?: Array<{ url: string; sortOrder: number }>;
	}

	interface Product {
		id: string;
		name: string;
		skus: SKU[];
	}

	let products = $state<Product[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let quantities = $state<Record<string, number>>({});

	onMount(async () => {
		await loadProducts();
	});

	async function loadProducts() {
		loading = true;
		error = null;

		try {
			console.log('[Catalog] Loading products...');
			const response = await authenticatedFetch<Product[]>('/client/products');
			console.log('[Catalog] Response received:', response);
			console.log('[Catalog] Is array:', Array.isArray(response));
			products = Array.isArray(response) ? response : [];
			console.log('[Catalog] Products count:', products.length);
			// Initialize quantities for all SKUs
			products.forEach((product) => {
				if (Array.isArray(product.skus)) {
					product.skus.forEach((sku) => {
						quantities[sku.skuId] = 1;
					});
				}
			});
		} catch (err) {
			console.log('[Catalog] Error:', err);
			const apiError = err as ApiError;
			error = apiError.message || $_('catalog.loadError');
		} finally {
			loading = false;
		}
	}

	async function addToCart(skuId: string) {
		error = null;
		successMessage = null;

		const quantity = quantities[skuId] || 1;

		try {
			await authenticatedFetch('/client/cart', {
				method: 'POST',
				body: JSON.stringify({ skuId, quantity })
			});
			successMessage = $_('catalog.addToCart') + ' ✓';
			setTimeout(() => {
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
			<Alert color="green" class="mb-4">
				{successMessage}
			</Alert>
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
					<Card>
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
											<p class="text-sm text-gray-600">
												{$_('catalog.price')}: {sku.price.toFixed(2)} zł
											</p>
										</div>
									</div>
									<div class="flex gap-2 items-center">
										<div class="flex-1">
											<label class="text-sm text-gray-600 block mb-1">{$_('catalog.quantity')}:</label>
											<Input
												type="number"
												min="1"
												value={quantities[sku.skuId]}
												oninput={(e: Event) =>
													updateQuantity(sku.skuId, parseInt((e.target as HTMLInputElement).value) || 1)}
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
