<script lang="ts">
	import { _ } from 'svelte-i18n';
	import { Button } from 'flowbite-svelte';
	import { fmt } from '$lib/utils/format';
	import { localizeProduct, sortedSkus } from '$lib/utils/product';
	import { primaryImage, type Product } from '$lib/types';
	import ProductImage from './ProductImage.svelte';
	import PackSizePicker from './PackSizePicker.svelte';
	import PriceBlock from './PriceBlock.svelte';
	import QuantityInput from './QuantityInput.svelte';

	let {
		product,
		onadd
	}: {
		product: Product;
		// Resolves to true when the item was added to the cart
		onadd: (skuId: string, quantity: number) => Promise<boolean>;
	} = $props();

	let skus = $derived(sortedSkus(product));
	let selectedId = $state<string | null>(null);
	let sku = $derived(skus.find((s) => s.skuId === selectedId) ?? skus[0]);
	let quantity = $state(1);
	let adding = $state(false);
	let justAdded = $state(false);
	let addedTimer: ReturnType<typeof setTimeout> | undefined;

	let text = $derived(localizeProduct(product, $fmt.locale));
	let href = $derived(`/product/${product.id}`);
	// Fall back to another variant's photo rather than showing an empty frame
	let imageUrl = $derived(
		primaryImage(sku) ?? skus.map((s) => primaryImage(s)).find((url) => url !== null) ?? null
	);
	let brandLine = $derived(
		[product.brand?.name, product.line?.name].filter(Boolean).join(' · ')
	);
	// Purpose and volume share one line; with several pack sizes the volume moves to the picker
	let attributes = $derived(
		[text.purpose, skus.length === 1 ? $fmt.packSize(sku) : null].filter(Boolean).join(' · ')
	);

	async function add() {
		if (adding) return;
		adding = true;
		try {
			if (await onadd(sku.skuId, quantity)) {
				justAdded = true;
				clearTimeout(addedTimer);
				addedTimer = setTimeout(() => (justAdded = false), 2000);
			}
		} finally {
			adding = false;
		}
	}
</script>

<article
	data-testid="product-card"
	class="flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200/80"
>
	<!-- Phone: photo on the left, text on the right. From sm up: photo on top. -->
	<div class="grid flex-1 grid-cols-[7.25rem_minmax(0,1fr)] sm:flex sm:flex-col">
		<a {href} tabindex="-1" aria-hidden="true" class="block p-3 pr-0 sm:p-0">
			<ProductImage src={imageUrl} alt="" class="aspect-square rounded-xl sm:rounded-none" />
		</a>
		<div class="flex min-w-0 flex-col p-4 pb-3 sm:flex-1">
			{#if brandLine}
				<p class="truncate text-xs font-medium uppercase tracking-wide text-gray-500">
					{brandLine}
				</p>
			{/if}
			<h2 class="mt-1 text-base font-semibold leading-snug text-gray-900 sm:text-lg">
				<a {href} class="hover:text-pink-700 focus-visible:underline focus-visible:outline-none">
					{text.name}
				</a>
			</h2>
			{#if attributes}
				<p class="mt-1 text-sm text-gray-600">{attributes}</p>
			{/if}
			{#if skus.length > 1}
				<div class="mt-3">
					<PackSizePicker
						{skus}
						selectedId={sku.skuId}
						name="size-{product.id}"
						onselect={(id) => (selectedId = id)}
					/>
				</div>
			{/if}
			<div class="mt-auto pt-3">
				<PriceBlock {sku} currency={product.currency} />
			</div>
		</div>
	</div>
	<div class="flex items-center gap-2 px-4 pb-4">
		<QuantityInput
			id="qty-{product.id}"
			value={quantity}
			onchange={(v) => (quantity = Math.max(1, v))}
		/>
		<Button
			color="primary"
			class="h-11 min-w-0 flex-1 px-3"
			disabled={adding}
			aria-label={$_('catalog.addNamedToCart', { values: { name: text.name } })}
			onclick={add}
		>
			{#if adding}
				{$_('catalog.adding')}
			{:else if justAdded}
				✓ {$_('catalog.added')}
			{:else}
				{$_('catalog.addShort')}
			{/if}
		</Button>
	</div>
</article>
