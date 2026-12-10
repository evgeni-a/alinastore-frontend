<script lang="ts">
	import { _ } from 'svelte-i18n';
	import { fmt } from '$lib/utils/format';
	import type { Sku } from '$lib/types';

	// Variant (pack size) choice. Selecting a size swaps volume, price and price per 100 ml together.
	let {
		skus,
		selectedId,
		name,
		onselect
	}: {
		skus: Sku[];
		selectedId: string;
		name: string;
		onselect: (skuId: string) => void;
	} = $props();
</script>

<fieldset class="min-w-0">
	<legend class="sr-only">{$_('catalog.choosePackSize')}</legend>
	<div class="flex flex-wrap gap-2">
		{#each skus as sku (sku.skuId)}
			<label
				class="inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pink-600 {selectedId ===
				sku.skuId
					? 'border-pink-600 bg-pink-50 text-pink-800'
					: 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'}"
			>
				<input
					type="radio"
					class="sr-only"
					{name}
					value={sku.skuId}
					checked={selectedId === sku.skuId}
					onchange={() => onselect(sku.skuId)}
				/>
				{$fmt.packSize(sku) ?? sku.skuCode ?? '—'}
			</label>
		{/each}
	</div>
</fieldset>
