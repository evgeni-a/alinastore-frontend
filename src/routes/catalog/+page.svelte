<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { _, isLoading as i18nLoading } from 'svelte-i18n';
	import { Alert, Button } from 'flowbite-svelte';
	import { browser } from '$app/environment';
	import { page } from '$app/stores';
	import { afterNavigate, replaceState } from '$app/navigation';
	import ProductCard from '$lib/components/ProductCard.svelte';
	import type { ApiError } from '$lib/utils/api';
	import { addToCart } from '$lib/utils/cartActions';
	import { catalogProducts, loadCatalog } from '$lib/stores/catalog';
	import { fmt } from '$lib/utils/format';
	import { categoryKey, localizeProduct, lowestPrice, searchText } from '$lib/utils/product';
	import type { Product, ProductCategory } from '$lib/types';
	import type { Snapshot } from './$types';

	type SortKey = '' | 'price_asc' | 'price_desc' | 'name_asc';
	const SORT_KEYS: SortKey[] = ['', 'price_asc', 'price_desc', 'name_asc'];
	// Display order of the known product types; ad-hoc categories follow alphabetically
	const TYPE_ORDER = [
		'cleansing',
		'toner',
		'cream',
		'serum',
		'mask',
		'peeling',
		'spf',
		'eye',
		'body',
		'hair',
		'set',
		'accessory'
	];

	// Filters live in the URL, so they survive a refresh and are restored by the Back button
	let type = $state('');
	let brand = $state('');
	let line = $state('');
	let sort = $state<SortKey>('');
	let query = $state('');

	function readFilters(params: URLSearchParams) {
		type = params.get('type') ?? '';
		brand = params.get('brand') ?? '';
		line = params.get('line') ?? '';
		const sortParam = params.get('sort') as SortKey;
		sort = SORT_KEYS.includes(sortParam) ? sortParam : '';
		query = params.get('q') ?? '';
	}

	// The address bar is the source of truth: on first render (so the browser can restore the
	// scroll position of a filtered list) and after every navigation that lands on this page.
	// replaceState() below is shallow and does not update $page.url, hence window.location.
	if (browser) readFilters(new URLSearchParams(window.location.search));
	afterNavigate(() => readFilters(new URLSearchParams(window.location.search)));

	let products = $derived($catalogProducts ?? []);
	let loading = $state($catalogProducts === null);
	let error = $state<string | null>(null);
	let successMessage = $state<string | null>(null);
	let successTimeout: ReturnType<typeof setTimeout> | undefined;
	let pendingScrollY: number | null = null;

	// Scroll position for the "product page → back" round trip. With a warm catalog cache the
	// browser restores it natively; this covers the case when the list has to be re-fetched.
	export const snapshot: Snapshot<number> = {
		capture: () => window.scrollY,
		restore: (scrollY) => {
			if (loading) pendingScrollY = scrollY;
			else tick().then(() => window.scrollTo(0, scrollY));
		}
	};

	onMount(async () => {
		try {
			await loadCatalog();
		} catch (err) {
			error = (err as ApiError).message || $_('catalog.loadError');
		} finally {
			loading = false;
			if (pendingScrollY !== null) {
				const y = pendingScrollY;
				pendingScrollY = null;
				await tick();
				window.scrollTo(0, y);
			}
		}
	});

	// ---- Facets, built from the products the customer can actually see ----

	let types = $derived.by(() => {
		const byKey = new Map<string, ProductCategory>();
		for (const product of products) {
			for (const category of product.categories ?? []) byKey.set(categoryKey(category), category);
		}
		const rank = (c: ProductCategory) => {
			const index = TYPE_ORDER.indexOf(c.code ?? '');
			return index === -1 ? TYPE_ORDER.length : index;
		};
		return [...byKey.values()].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
	});

	let brands = $derived.by(() => {
		const byId = new Map<string, string>();
		for (const product of products) {
			if (product.brand) byId.set(product.brand.id, product.brand.name);
		}
		return [...byId].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
	});

	// Lines of the chosen brand; without a brand every line is listed with its brand name
	let lines = $derived.by(() => {
		const byId = new Map<string, string>();
		for (const product of products) {
			if (!product.line || (brand && product.brand?.id !== brand)) continue;
			const label =
				brand || !product.brand ? product.line.name : `${product.brand.name} · ${product.line.name}`;
			byId.set(product.line.id, label);
		}
		return [...byId].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
	});

	function typeLabel(category: ProductCategory): string {
		// Known types are translated; categories created ad hoc in the admin panel show their own name
		return category.code
			? $_(`productTypes.${category.code}`, { default: category.name })
			: category.name;
	}

	let visible = $derived.by(() => {
		const needle = query.trim().toLowerCase();
		const result = products.filter(
			(product: Product) =>
				(!type || (product.categories ?? []).some((c) => categoryKey(c) === type)) &&
				(!brand || product.brand?.id === brand) &&
				(!line || product.line?.id === line) &&
				(!needle || searchText(product).includes(needle))
		);
		if (sort === 'price_asc') result.sort((a, b) => lowestPrice(a) - lowestPrice(b));
		else if (sort === 'price_desc') result.sort((a, b) => lowestPrice(b) - lowestPrice(a));
		else if (sort === 'name_asc') {
			const name = (p: Product) => localizeProduct(p, $fmt.locale).name;
			result.sort((a, b) => name(a).localeCompare(name(b), $fmt.locale));
		}
		return result;
	});

	let hasFilters = $derived(Boolean(type || brand || line || query.trim()));

	function syncUrl() {
		const url = new URL(window.location.href);
		const entries: Record<string, string> = { type, brand, line, sort, q: query };
		for (const [key, value] of Object.entries(entries)) {
			if (value) url.searchParams.set(key, value);
			else url.searchParams.delete(key);
		}
		replaceState(url, $page.state);
	}

	function setType(value: string) {
		type = value;
		syncUrl();
	}

	function onBrandChange() {
		// A line belongs to one brand: drop it when it no longer matches
		if (line && !lines.some((l) => l.id === line)) line = '';
		syncUrl();
	}

	function clearFilters() {
		type = '';
		brand = '';
		line = '';
		query = '';
		syncUrl();
	}

	async function handleAdd(skuId: string, quantity: number): Promise<boolean> {
		error = null;
		try {
			await addToCart(skuId, quantity);
			successMessage = $_('catalog.addedToCart');
			clearTimeout(successTimeout);
			successTimeout = setTimeout(() => (successMessage = null), 3000);
			return true;
		} catch (err) {
			error = (err as ApiError).message || $_('common.error');
			return false;
		}
	}

	const selectClass =
		'h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-pink-600 focus:ring-pink-600';
	const labelClass = 'mb-1 block text-xs font-medium text-gray-600';
</script>

{#if $i18nLoading}
	<div class="text-center py-12">
		<p class="text-gray-600">Loading...</p>
	</div>
{:else}
	<div class="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
		<h1 class="mb-4 text-2xl font-bold text-gray-900 sm:mb-6 sm:text-3xl">{$_('catalog.title')}</h1>

		{#if error}
			<Alert color="red" class="mb-4">{error}</Alert>
		{/if}

		<div class="pointer-events-none fixed inset-x-4 top-16 z-50 flex justify-end sm:top-20" role="status">
			{#if successMessage}
				<Alert color="green" class="pointer-events-auto shadow-lg">
					{successMessage}
					<a href="/cart" class="ml-2 font-semibold underline">{$_('product.goToCart')}</a>
				</Alert>
			{/if}
		</div>

		{#if loading}
			<div class="text-center py-12">
				<p class="text-gray-600">{$_('common.loading')}</p>
			</div>
		{:else if products.length === 0}
			<div class="text-center py-12">
				<p class="text-gray-600">{$_('catalog.noProducts')}</p>
			</div>
		{:else}
			{#if types.length > 0}
				<!-- Quick product type filters; scroll sideways on a phone -->
				<div
					class="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
					role="group"
					aria-label={$_('catalog.productType')}
				>
					{#each [null, ...types] as category (category ? categoryKey(category) : '')}
						{@const key = category ? categoryKey(category) : ''}
						<button
							type="button"
							aria-pressed={type === key}
							class="inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600 {type ===
							key
								? 'border-pink-600 bg-pink-600 text-white'
								: 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'}"
							onclick={() => setType(key)}
						>
							{category ? typeLabel(category) : $_('catalog.allTypes')}
						</button>
					{/each}
				</div>
			{/if}

			<div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
				<div class="col-span-2 lg:col-span-1">
					<label for="catalog-search" class={labelClass}>{$_('catalog.search')}</label>
					<input
						id="catalog-search"
						type="search"
						class={selectClass}
						placeholder={$_('catalog.searchPlaceholder')}
						bind:value={query}
						oninput={syncUrl}
					/>
				</div>
				{#if brands.length > 1}
					<div>
						<label for="catalog-brand" class={labelClass}>{$_('catalog.brand')}</label>
						<select id="catalog-brand" class={selectClass} bind:value={brand} onchange={onBrandChange}>
							<option value="">{$_('catalog.allBrands')}</option>
							{#each brands as option (option.id)}
								<option value={option.id}>{option.name}</option>
							{/each}
						</select>
					</div>
				{/if}
				{#if lines.length > 1}
					<div>
						<label for="catalog-line" class={labelClass}>{$_('catalog.line')}</label>
						<select id="catalog-line" class={selectClass} bind:value={line} onchange={syncUrl}>
							<option value="">{$_('catalog.allLines')}</option>
							{#each lines as option (option.id)}
								<option value={option.id}>{option.name}</option>
							{/each}
						</select>
					</div>
				{/if}
				<div class="col-span-2 sm:col-span-1">
					<label for="catalog-sort" class={labelClass}>{$_('catalog.sort')}</label>
					<select id="catalog-sort" class={selectClass} bind:value={sort} onchange={syncUrl}>
						<option value="">{$_('catalog.sortDefault')}</option>
						<option value="price_asc">{$_('catalog.sortPriceAsc')}</option>
						<option value="price_desc">{$_('catalog.sortPriceDesc')}</option>
						<option value="name_asc">{$_('catalog.sortNameAsc')}</option>
					</select>
				</div>
			</div>

			<div class="mb-4 flex min-h-8 items-center justify-between gap-3 text-sm text-gray-600">
				<p aria-live="polite">{$_('catalog.resultsCount', { values: { count: visible.length } })}</p>
				{#if hasFilters}
					<button
						type="button"
						class="font-medium text-pink-700 underline-offset-2 hover:underline"
						onclick={clearFilters}
					>
						{$_('catalog.clearFilters')}
					</button>
				{/if}
			</div>

			{#if visible.length === 0}
				<div class="rounded-2xl bg-white px-4 py-12 text-center ring-1 ring-gray-200/80">
					<p class="mb-4 text-gray-600">{$_('catalog.noResults')}</p>
					<Button color="light" onclick={clearFilters}>{$_('catalog.clearFilters')}</Button>
				</div>
			{:else}
				<ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
					{#each visible as product (product.id)}
						<li><ProductCard {product} onadd={handleAdd} /></li>
					{/each}
				</ul>
			{/if}
		{/if}
	</div>
{/if}
