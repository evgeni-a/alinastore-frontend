<script lang="ts">
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { Card, Alert, Badge, Button } from 'flowbite-svelte';
	import ReorderDialog from '$lib/components/ReorderDialog.svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';
	import { catalogProducts, loadCatalog } from '$lib/stores/catalog';
	import { fmt } from '$lib/utils/format';
	import { localizeProduct } from '$lib/utils/product';
	import type { Order, OrderItem, OrderStatus, Product, ReorderResult } from '$lib/types';

	let orders = $state<Order[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let reorderOf = $state<Order | null>(null);
	let reorderResult = $state<ReorderResult | null>(null);

	const STATUS_COLORS: Record<OrderStatus, 'gray' | 'blue' | 'yellow' | 'green' | 'red'> = {
		DRAFT: 'gray',
		NEW: 'blue',
		SUBMITTED: 'blue',
		PROCESSING: 'yellow',
		COMPLETED: 'green',
		CANCELLED: 'red'
	};

	onMount(async () => {
		// Current catalog is only used to show today's localized names and product links;
		// prices and composition always come from the saved order itself
		loadCatalog().catch(() => {});
		try {
			const response = await authenticatedFetch<Order[]>('/client/orders');
			orders = (Array.isArray(response) ? response : [])
				.filter((order) => order.status !== 'DRAFT')
				.sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''));
		} catch (err) {
			const apiError = err as ApiError;
			error = apiError.message || $_('orders.loadError');
		} finally {
			loading = false;
		}
	});

	let productBySku = $derived.by(() => {
		const map = new Map<string, Product>();
		for (const product of $catalogProducts ?? []) {
			for (const sku of product.skus) map.set(sku.skuId, product);
		}
		return map;
	});

	// Localized name when the product is still in the catalog, otherwise the name saved in the order
	function itemName(item: OrderItem): string {
		const product = productBySku.get(item.skuId);
		return product ? localizeProduct(product, $fmt.locale).name : item.productName;
	}
</script>

<div class="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
	<h1 class="mb-4 text-2xl font-bold text-gray-900 sm:mb-8 sm:text-3xl">{$_('orders.title')}</h1>

	{#if error}
		<Alert color="red" class="mb-4">
			{error}
		</Alert>
	{/if}

	<div role="status">
		{#if reorderResult}
			<Alert color="green" class="mb-4">
				{$_('reorder.success', { values: { count: reorderResult.addedLines } })}
				<a href="/cart" class="ml-1 font-semibold underline">{$_('product.goToCart')}</a>
			</Alert>
		{/if}
	</div>

	{#if loading}
		<div class="text-center py-12">
			<p class="text-gray-600">{$_('common.loading')}</p>
		</div>
	{:else if orders.length === 0}
		<Card class="max-w-none">
			<div class="text-center py-12">
				<p class="text-gray-600 text-lg mb-6">{$_('orders.empty')}</p>
				<Button href="/catalog" color="light">{$_('cart.backToCatalog')}</Button>
			</div>
		</Card>
	{:else}
		<ul class="space-y-4">
			{#each orders as order (order.id)}
				<li>
					<article
						data-testid="order-card"
						class="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200/80 sm:p-6"
					>
						<header class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
							<div>
								<h2 class="text-lg font-semibold text-gray-900">
									{#if order.submittedAt}
										{$fmt.day(order.submittedAt)}
									{:else}
										{$_('orders.order')}
									{/if}
								</h2>
								<div class="mt-1">
									<Badge color={STATUS_COLORS[order.status] ?? 'gray'}>
										{$_(`orders.statuses.${order.status}`)}
									</Badge>
								</div>
							</div>
							<p class="text-xl font-bold text-gray-900" data-testid="order-total">
								{$fmt.money(order.total, order.currency)}
							</p>
						</header>

						<ul class="mt-4 space-y-2">
							{#each order.items as item (item.id)}
								{@const product = productBySku.get(item.skuId)}
								{@const size = $fmt.packSize(item)}
								<li class="flex items-baseline justify-between gap-3 text-sm">
									<span class="min-w-0 text-gray-800">
										{#if product}
											<a href="/product/{product.id}" class="font-medium hover:text-pink-700 hover:underline">
												{itemName(item)}
											</a>
										{:else}
											<span class="font-medium">{itemName(item)}</span>
										{/if}
										<span class="text-gray-500">
											{#if size}· {size}{/if} ×&nbsp;{item.quantity}
										</span>
									</span>
									<span class="shrink-0 font-medium text-gray-900">
										{$fmt.money(item.total, order.currency)}
									</span>
								</li>
							{/each}
						</ul>

						<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
							<details class="min-w-0 text-sm text-gray-600">
								<summary class="inline-flex min-h-11 cursor-pointer items-center font-medium">
									{$_('orders.details')}
								</summary>
								<dl class="mt-1 space-y-1 pb-1">
									<div>
										<dt class="inline text-gray-500">{$_('orders.orderNumber')}:</dt>
										<dd class="inline break-all font-mono text-xs text-gray-700">{order.id}</dd>
									</div>
									{#if order.submittedAt}
										<div>
											<dt class="inline text-gray-500">{$_('orders.date')}:</dt>
											<dd class="inline text-gray-700">{$fmt.dateTime(order.submittedAt)}</dd>
										</div>
									{/if}
									{#each order.items as item (item.id)}
										<div>
											<dt class="inline text-gray-500">{item.productName} — {$_('orders.unitPrice')}:</dt>
											<dd class="inline text-gray-700">{$fmt.money(item.price, order.currency)}</dd>
										</div>
									{/each}
								</dl>
							</details>
							<Button
								color="primary"
								outline
								class="h-11 w-full sm:w-auto"
								onclick={() => {
									reorderResult = null;
									reorderOf = order;
								}}
							>
								{$_('orders.buyAgain')}
							</Button>
						</div>
					</article>
				</li>
			{/each}
		</ul>
	{/if}
</div>

{#if reorderOf}
	<ReorderDialog
		order={reorderOf}
		onclose={() => (reorderOf = null)}
		onadded={(result) => (reorderResult = result)}
	/>
{/if}
