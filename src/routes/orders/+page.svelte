<script lang="ts">
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { Card, Alert, Badge, Button } from 'flowbite-svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';
	import { formatPrice, formatDate } from '$lib/utils/format';
	import type { Order, OrderStatus } from '$lib/types';

	let orders = $state<Order[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	const STATUS_COLORS: Record<OrderStatus, 'gray' | 'blue' | 'yellow' | 'green' | 'red'> = {
		DRAFT: 'gray',
		NEW: 'blue',
		SUBMITTED: 'blue',
		PROCESSING: 'yellow',
		COMPLETED: 'green',
		CANCELLED: 'red'
	};

	onMount(async () => {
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
</script>

<div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
	<h1 class="text-3xl font-bold text-gray-900 mb-8">{$_('orders.title')}</h1>

	{#if error}
		<Alert color="red" class="mb-4">
			{error}
		</Alert>
	{/if}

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
		<div class="space-y-4">
			{#each orders as order (order.id)}
				<Card class="max-w-none">
					<div class="flex flex-wrap items-center justify-between gap-2 mb-3">
						<div>
							<p class="font-semibold text-gray-900">
								{$_('orders.order')}
								<span class="text-gray-500 font-normal text-sm">#{order.id.slice(0, 8)}</span>
							</p>
							{#if order.submittedAt}
								<p class="text-sm text-gray-500">{formatDate(order.submittedAt)}</p>
							{/if}
						</div>
						<div class="flex items-center gap-4">
							<Badge color={STATUS_COLORS[order.status] ?? 'gray'}>
								{$_(`orders.statuses.${order.status}`)}
							</Badge>
							<span class="font-bold text-gray-900">{formatPrice(order.total)}</span>
						</div>
					</div>
					<div class="border-t pt-3">
						<p class="text-sm font-medium text-gray-700 mb-2">{$_('orders.items')}:</p>
						<ul class="space-y-1">
							{#each order.items as item (item.id)}
								<li class="flex justify-between text-sm text-gray-600">
									<span>
										{item.productName}{#if item.variant}
											· {item.variant}{/if}
										× {item.quantity}
									</span>
									<span>{formatPrice(item.total)}</span>
								</li>
							{/each}
						</ul>
					</div>
				</Card>
			{/each}
		</div>
	{/if}
</div>
