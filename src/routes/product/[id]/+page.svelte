<script lang="ts">
	import { _, isLoading as i18nLoading } from 'svelte-i18n';
	import { Alert, Button } from 'flowbite-svelte';
	import { page } from '$app/stores';
	import { afterNavigate } from '$app/navigation';
	import ProductImage from '$lib/components/ProductImage.svelte';
	import PackSizePicker from '$lib/components/PackSizePicker.svelte';
	import PriceBlock from '$lib/components/PriceBlock.svelte';
	import QuantityInput from '$lib/components/QuantityInput.svelte';
	import { authenticatedFetch, type ApiError } from '$lib/utils/api';
	import { addToCart } from '$lib/utils/cartActions';
	import { fmt } from '$lib/utils/format';
	import { localizeProduct, looksLikeInci, sortedSkus } from '$lib/utils/product';
	import type { Product } from '$lib/types';

	const STORE_TITLE = 'Alina Store';

	let product = $state<Product | null>(null);
	let loading = $state(true);
	let notFound = $state(false);
	let error = $state<string | null>(null);

	let selectedId = $state<string | null>(null);
	let imageIndex = $state(0);
	let quantity = $state(1);
	let adding = $state(false);
	let added = $state(false);

	let productId = $derived($page.params.id);

	// Direct link: the product is always fetched from the API, which applies the access rules
	$effect(() => {
		if (productId) load(productId);
	});

	// Coming from the catalog: go back in history so its filters and scroll position are restored
	let cameFromCatalog = false;
	afterNavigate(({ from }) => {
		cameFromCatalog = from?.url?.pathname === '/catalog';
	});

	function backToCatalog(event: MouseEvent) {
		if (!cameFromCatalog) return;
		event.preventDefault();
		history.back();
	}

	async function load(id: string) {
		loading = true;
		notFound = false;
		error = null;
		product = null;
		selectedId = null;
		imageIndex = 0;
		added = false;
		try {
			product = await authenticatedFetch<Product>(`/client/products/${id}`);
		} catch (err) {
			const apiError = err as ApiError;
			// 400 = malformed id in the URL; both mean "nothing to show here"
			if (apiError.status === 404 || apiError.status === 400) notFound = true;
			else error = apiError.message || $_('product.loadError');
		} finally {
			loading = false;
		}
	}

	let skus = $derived(product ? sortedSkus(product) : []);
	let sku = $derived(skus.find((s) => s.skuId === selectedId) ?? skus[0]);
	let text = $derived(product ? localizeProduct(product, $fmt.locale) : null);

	// Gallery: photos of the selected pack (main photo first), e.g. texture or application shots
	let images = $derived.by(() => {
		const own = [...(sku?.images ?? [])].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
		if (own.length > 0) return own;
		return skus.flatMap((s) => s.images ?? []).slice(0, 1);
	});
	let currentImage = $derived(images[Math.min(imageIndex, images.length - 1)]?.url ?? null);

	let brandLine = $derived(
		[product?.brand?.name, product?.line?.name].filter(Boolean).join(' · ')
	);
	let attributes = $derived(
		[text?.purpose, skus.length === 1 && sku ? $fmt.packSize(sku) : null].filter(Boolean).join(' · ')
	);

	// The stored description is shown only when it adds something: not when it merely repeats
	// the name, and not when it is in a script the current language does not use.
	let description = $derived.by(() => {
		if (!product || !text) return null;
		if (text.description) return text.description;
		const original = product.description?.trim();
		if (!original) return null;
		const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
		if (same(original, text.name) || same(original, product.name)) return null;
		const cyrillicUi = $fmt.locale.startsWith('ru') || $fmt.locale.startsWith('uk');
		if (!looksLikeInci(original) && !cyrillicUi) return null;
		return original;
	});
	let ingredients = $derived(product?.ingredients?.trim() || null);

	function selectSku(id: string) {
		selectedId = id;
		imageIndex = 0;
		added = false;
	}

	async function add() {
		if (adding || !sku) return;
		adding = true;
		error = null;
		try {
			await addToCart(sku.skuId, quantity);
			added = true;
		} catch (err) {
			error = (err as ApiError).message || $_('common.error');
		} finally {
			adding = false;
		}
	}

	// Tab title: the product name while this page is open, the store name again afterwards
	$effect(() => {
		if (text) document.title = `${text.name} · ${STORE_TITLE}`;
		return () => {
			document.title = STORE_TITLE;
		};
	});

	const sectionTitle = 'text-lg font-semibold text-gray-900';
</script>

{#if !$i18nLoading}
	<div class="mx-auto max-w-5xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
		<nav class="mb-3 sm:mb-6">
			<a
				href="/catalog"
				class="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900"
				onclick={backToCatalog}
			>
				<span aria-hidden="true">←</span>
				{$_('product.backToCatalog')}
			</a>
		</nav>

		{#if loading}
			<p class="py-12 text-center text-gray-600">{$_('common.loading')}</p>
		{:else if notFound}
			<div class="rounded-2xl bg-white px-4 py-12 text-center ring-1 ring-gray-200/80">
				<h1 class="mb-2 text-xl font-semibold text-gray-900">{$_('product.notFound')}</h1>
				<p class="mb-6 text-gray-600">{$_('product.notFoundHint')}</p>
				<Button href="/catalog" color="light">{$_('cart.backToCatalog')}</Button>
			</div>
		{:else if !product || !text || !sku}
			<Alert color="red">{error ?? $_('product.loadError')}</Alert>
		{:else}
			<div class="grid gap-5 md:grid-cols-2 md:gap-10">
				<section aria-label={$_('product.gallery')}>
					<ProductImage
						src={currentImage}
						alt={text.name}
						class="mx-auto aspect-square max-w-sm rounded-2xl md:max-w-none"
						eager
					/>
					{#if images.length > 1}
						<ul class="mt-3 flex gap-2 overflow-x-auto pb-1">
							{#each images as image, index (image.url)}
								<li>
									<button
										type="button"
										aria-label={$_('product.showPhoto', { values: { n: index + 1 } })}
										aria-current={index === imageIndex}
										class="block overflow-hidden rounded-lg ring-2 ring-offset-1 {index === imageIndex
											? 'ring-pink-600'
											: 'ring-transparent hover:ring-gray-300'}"
										onclick={() => (imageIndex = index)}
									>
										<ProductImage src={image.url} alt="" class="h-16 w-16" />
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				</section>

				<section class="min-w-0">
					{#if brandLine}
						<p class="text-xs font-medium uppercase tracking-wide text-gray-500">{brandLine}</p>
					{/if}
					<h1 class="mt-1 text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">{text.name}</h1>
					{#if attributes}
						<p class="mt-2 text-base text-gray-600">{attributes}</p>
					{/if}
					{#if skus.length > 1}
						<div class="mt-4">
							<p class="mb-2 text-sm font-medium text-gray-700">{$_('catalog.packSize')}</p>
							<PackSizePicker {skus} selectedId={sku.skuId} name="size" onselect={selectSku} />
						</div>
					{/if}

					<div class="mt-5">
						<PriceBlock {sku} currency={product.currency} size="lg" />
					</div>

					{#if error}
						<Alert color="red" class="mt-4">{error}</Alert>
					{/if}

					<div class="mt-5 flex items-center gap-3">
						<QuantityInput
							id="qty-product"
							value={quantity}
							onchange={(v) => (quantity = Math.max(1, v))}
						/>
						<Button color="primary" class="h-11 flex-1 sm:max-w-xs" disabled={adding} onclick={add}>
							{adding ? $_('catalog.adding') : $_('catalog.addToCart')}
						</Button>
					</div>
					<div class="mt-3 min-h-6 text-sm" role="status">
						{#if added}
							<span class="font-medium text-green-700">✓ {$_('catalog.addedToCart')}.</span>
							<a href="/cart" class="ml-1 font-semibold text-pink-700 underline">
								{$_('product.goToCart')}
							</a>
						{/if}
					</div>
				</section>
			</div>

			<div class="mt-8 max-w-3xl space-y-7 sm:mt-12">
				{#if text.purpose}
					<section>
						<h2 class={sectionTitle}>{$_('product.forWhom')}</h2>
						<p class="mt-2 text-gray-700">{text.purpose}</p>
					</section>
				{/if}
				{#if description}
					<section>
						<h2 class={sectionTitle}>{$_('product.description')}</h2>
						<p class="mt-2 whitespace-pre-line text-gray-700">{description}</p>
					</section>
				{/if}
				{#if text.usage}
					<section>
						<h2 class={sectionTitle}>{$_('product.howToUse')}</h2>
						<p class="mt-2 whitespace-pre-line text-gray-700">{text.usage}</p>
					</section>
				{/if}
				{#if ingredients}
					<section>
						<h2 class={sectionTitle}>
							{looksLikeInci(ingredients)
								? $_('product.ingredientsInci')
								: $_('product.keyIngredients')}
						</h2>
						<p class="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">{ingredients}</p>
					</section>
				{/if}
				<dl class="grid grid-cols-1 gap-x-8 gap-y-3 border-t border-gray-200 pt-5 text-sm sm:grid-cols-2">
					<div>
						<dt class="text-gray-500">{$_('product.packagingName')}</dt>
						<dd class="font-medium text-gray-900">{product.name}</dd>
					</div>
					{#if sku.skuCode}
						<div>
							<dt class="text-gray-500">{$_('product.skuCode')}</dt>
							<dd class="font-medium text-gray-900">{sku.skuCode}</dd>
						</div>
					{/if}
				</dl>
			</div>
		{/if}
	</div>
{/if}
