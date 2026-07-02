<script lang="ts">
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import {
		Card,
		Button,
		Input,
		Alert,
		Table,
		TableHead,
		TableHeadCell,
		TableBody,
		TableBodyRow,
		TableBodyCell
	} from 'flowbite-svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';
	import { setCartFromOrder } from '$lib/stores/cart';
	import { formatPrice } from '$lib/utils/format';
	import type { Order, OrderConfirmation } from '$lib/types';

	let cart = $state<Order | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let submitting = $state(false);
	let confirmedOrderId = $state<string | null>(null);

	onMount(async () => {
		await loadCart();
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

<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
	<h1 class="text-3xl font-bold text-gray-900 mb-8">{$_('cart.title')}</h1>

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
		<Card class="max-w-none">
			<h5 class="text-xl font-bold mb-4">{$_('cart.yourCart')}</h5>

			<Table hoverable={true}>
				<TableHead>
					<TableHeadCell>{$_('cart.item')}</TableHeadCell>
					<TableHeadCell>{$_('cart.unitPrice')}</TableHeadCell>
					<TableHeadCell>{$_('cart.quantity')}</TableHeadCell>
					<TableHeadCell>{$_('cart.subtotal')}</TableHeadCell>
					<TableHeadCell>
						<span class="sr-only">Actions</span>
					</TableHeadCell>
				</TableHead>
				<TableBody>
					{#each cart.items as item (item.skuId)}
						<TableBodyRow>
							<TableBodyCell class="font-medium">
								{item.productName}{#if item.variant}
									<span class="text-gray-500 font-normal"> · {item.variant}</span>
								{/if}
							</TableBodyCell>
							<TableBodyCell>
								{formatPrice(item.price)}
							</TableBodyCell>
							<TableBodyCell>
								<Input
									type="number"
									min="1"
									value={item.quantity}
									onchange={(e: Event) =>
										updateQuantity(item.skuId, parseInt((e.target as HTMLInputElement).value) || 1)}
									class="w-24"
									size="sm"
								/>
							</TableBodyCell>
							<TableBodyCell>
								{formatPrice(item.total)}
							</TableBodyCell>
							<TableBodyCell>
								<Button color="red" size="xs" onclick={() => removeItem(item.skuId)}>
									{$_('common.delete')}
								</Button>
							</TableBodyCell>
						</TableBodyRow>
					{/each}
				</TableBody>
			</Table>

			<div class="mt-6 border-t pt-6">
				<div class="flex justify-between items-center mb-6">
					<span class="text-xl font-bold text-gray-900">{$_('cart.total')}:</span>
					<span class="text-2xl font-bold text-gray-900">
						{formatPrice(cart.total)}
					</span>
				</div>

				<div class="flex justify-between items-center">
					<Button href="/catalog" color="light">{$_('cart.backToCatalog')}</Button>
					<Button color="primary" size="lg" onclick={submitOrder} disabled={submitting}>
						{submitting ? $_('common.loading') : $_('cart.submitOrder')}
					</Button>
				</div>
			</div>
		</Card>
	{/if}
</div>
