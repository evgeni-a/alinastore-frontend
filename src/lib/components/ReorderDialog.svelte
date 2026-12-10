<script lang="ts">
	import { onMount } from 'svelte';
	import { _ } from 'svelte-i18n';
	import { Alert, Button } from 'flowbite-svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';
	import { setCartFromOrder } from '$lib/stores/cart';
	import { fmt } from '$lib/utils/format';
	import { localizeProduct } from '$lib/utils/product';
	import type { Order, ReorderPreview, ReorderResult } from '$lib/types';

	// "Buy again": shows what would be added today (availability, today's prices) and only
	// then adds it to the cart. The original order is never changed.
	let {
		order,
		onclose,
		onadded
	}: {
		order: Order;
		onclose: () => void;
		onadded: (result: ReorderResult) => void;
	} = $props();

	let dialog: HTMLDialogElement;
	let preview = $state<ReorderPreview | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let submitting = $state(false);

	let availableCount = $derived(preview?.lines.filter((l) => l.currentPrice !== null).length ?? 0);
	let unavailableCount = $derived((preview?.lines.length ?? 0) - availableCount);
	let keepsCartItems = $derived(preview?.lines.some((l) => l.cartQuantity > 0) ?? false);

	onMount(() => {
		// Native modal dialog: focus trap, Escape to close and focus return come for free
		dialog.showModal();
		loadPreview();
	});

	async function loadPreview() {
		loading = true;
		error = null;
		try {
			preview = await authenticatedFetch<ReorderPreview>(`/client/orders/${order.id}/reorder`);
		} catch (err) {
			error = $_('reorder.loadError');
			console.error('Reorder preview failed', err as ApiError);
		} finally {
			loading = false;
		}
	}

	async function confirm() {
		// Guard against double clicks / double submits while the request is in flight
		if (submitting || availableCount === 0) return;
		submitting = true;
		error = null;
		try {
			const result = await authenticatedFetch<ReorderResult>(`/client/orders/${order.id}/reorder`, {
				method: 'POST'
			});
			setCartFromOrder(result.cart);
			onadded(result);
			dialog.close();
		} catch (err) {
			// 409: everything became unavailable between the preview and the confirmation
			if ((err as ApiError).status === 409) await loadPreview();
			else error = $_('reorder.error');
		} finally {
			submitting = false;
		}
	}

	function oncancel(event: Event) {
		// Do not let Escape close the dialog in the middle of the request
		if (submitting) event.preventDefault();
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="reorder-title"
	class="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-2xl bg-white p-0 shadow-xl backdrop:bg-gray-900/50"
	onclose={onclose}
	{oncancel}
>
	<div class="flex max-h-[85dvh] flex-col">
		<header class="flex items-start justify-between gap-3 px-5 pt-5">
			<div>
				<h2 id="reorder-title" class="text-xl font-bold text-gray-900">{$_('reorder.title')}</h2>
				{#if order.submittedAt}
					<p class="text-sm text-gray-500">
						{$_('orders.orderFrom', { values: { date: $fmt.day(order.submittedAt) } })}
					</p>
				{/if}
			</div>
			<button
				type="button"
				class="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
				aria-label={$_('common.close')}
				disabled={submitting}
				onclick={() => dialog.close()}
			>
				<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
					<path stroke-linecap="round" stroke-width="2" d="M6 6l12 12M18 6L6 18" />
				</svg>
			</button>
		</header>

		<div class="overflow-y-auto px-5 py-4">
			{#if loading}
				<p class="py-8 text-center text-gray-600">{$_('common.loading')}</p>
			{:else if !preview}
				<Alert color="red">{error}</Alert>
				<Button color="light" class="mt-4" onclick={loadPreview}>{$_('common.retry')}</Button>
			{:else}
				<p class="mb-4 text-sm text-gray-600">{$_('reorder.intro')}</p>

				{#if availableCount === 0}
					<p class="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
						{$_('reorder.nothingAvailable')}
					</p>
				{:else if unavailableCount > 0}
					<p class="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
						{$_('reorder.someUnavailable')}
					</p>
				{/if}
				{#if error}
					<Alert color="red" class="mb-4">{error}</Alert>
				{/if}

				<ul class="divide-y divide-gray-100">
					{#each preview.lines as line (line.skuId)}
						{@const name = localizeProduct(
							{ name: line.productName, translations: line.translations },
							$fmt.locale
						).name}
						{@const available = line.currentPrice !== null}
						<li class="py-3" data-testid="reorder-line" data-status={line.status}>
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<p class="font-medium {available ? 'text-gray-900' : 'text-gray-500'}">{name}</p>
									<p class="text-sm text-gray-500">
										{[
											$fmt.packSize(line),
											$_('common.quantityShort', { values: { count: line.quantity } })
										]
											.filter(Boolean)
											.join(' · ')}
									</p>
								</div>
								{#if available}
									<div class="shrink-0 text-right">
										<p class="font-semibold text-gray-900">
											{$fmt.money(line.currentPrice, preview.currency)}
										</p>
										{#if line.status === 'PRICE_CHANGED'}
											<p class="text-xs text-gray-500 line-through">
												{$fmt.money(line.originalPrice, preview.currency)}
											</p>
										{/if}
									</div>
								{/if}
							</div>
							{#if !available}
								<p class="mt-1 text-sm font-medium text-red-700">{$_('reorder.unavailable')}</p>
							{:else}
								{#if line.status === 'PRICE_CHANGED'}
									<p class="mt-1 text-sm font-medium text-amber-700">
										{$_('reorder.priceChanged')} ·
										{$_('reorder.previousPrice', {
											values: { price: $fmt.money(line.originalPrice, preview.currency) }
										})}
									</p>
								{/if}
								{#if line.cartQuantity > 0}
									<p class="mt-1 text-sm text-gray-600">
										{$_('reorder.alreadyInCart', { values: { count: line.cartQuantity } })}
									</p>
								{/if}
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		{#if preview}
			<footer class="border-t border-gray-100 px-5 py-4">
				{#if availableCount > 0}
					<div class="mb-1 flex items-baseline justify-between gap-3">
						<span class="text-sm text-gray-600">{$_('reorder.total')}</span>
						<span class="text-xl font-bold text-gray-900" data-testid="reorder-total">
							{$fmt.money(preview.total, preview.currency)}
						</span>
					</div>
					<p class="mb-3 text-xs text-gray-500">{$_('reorder.cartKept')}</p>
				{/if}
				<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
					<Button color="light" class="h-11" disabled={submitting} onclick={() => dialog.close()}>
						{$_('common.cancel')}
					</Button>
					{#if availableCount > 0}
						<Button color="primary" class="h-11" disabled={submitting} onclick={confirm}>
							{#if submitting}
								{$_('reorder.processing')}
							{:else if unavailableCount > 0}
								{$_('reorder.confirmAvailable')}
							{:else}
								{$_('reorder.confirm')}
							{/if}
						</Button>
					{/if}
				</div>
			</footer>
		{/if}
	</div>
</dialog>
