<script lang="ts">
	import { _ } from 'svelte-i18n';
	import { fmt } from '$lib/utils/format';
	import type { Sku } from '$lib/types';

	// What the customer pays for one pack, and - visually secondary - the price per 100 ml.
	let {
		sku,
		currency,
		size = 'md'
	}: {
		sku: Sku;
		currency: string | undefined;
		size?: 'md' | 'lg';
	} = $props();

	let per100 = $derived($fmt.per100Ml(sku.price, sku, currency));
</script>

<div>
	{#if sku.personalPrice}
		<p class="text-xs font-medium text-pink-700">{$_('catalog.yourPrice')}</p>
	{/if}
	<p
		data-testid="pack-price"
		class="font-bold leading-tight text-gray-900 {size === 'lg' ? 'text-3xl' : 'text-xl'}"
	>
		{$fmt.money(sku.price, currency)}
	</p>
	{#if per100}
		<p data-testid="price-per-100" class="mt-0.5 text-sm text-gray-500">
			<span class="sr-only">{$_('catalog.pricePer100')}: </span>{per100}
		</p>
	{/if}
</div>
